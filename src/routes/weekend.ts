// src/routes/weekend.ts — État partagé public de la page « Week-end au gîte ».
//
// Une seule ligne JSONB contient tout l'état collaboratif, couleurs comprises.
// Les routes sont montées AVANT l'authentification : aucun compte n'est requis.
// Les requêtes utilisent l'instance Prisma unique de src/db.ts, comme les autres
// routes du backend, afin de réutiliser sa connexion PostgreSQL existante.
//
// Concurrence : le PUT accepte un `baseUpdatedAt` optionnel. Quand il est fourni,
// l'écriture n'a lieu que si la version stockée correspond encore à cette base
// (contrôle de version optimiste, atomique via WHERE dans ON CONFLICT). Sinon la
// route répond 409 avec l'état courant afin que le client fusionne puis réessaie.
// Sans `baseUpdatedAt`, le comportement last-write-wins historique est conservé.
// ============================================================

import { Router } from "express";

import { asyncHandler } from "../auth";
import { prisma } from "../db";

const router = Router();
const WEEKEND_ROW_ID = "main";

interface WeekendRow {
  data: unknown;
  updated_at: Date;
}

/** GET /api/weekend — retourne l'état courant ou 404 s'il n'existe pas encore. */
router.get("/", asyncHandler(async (_req, res) => {
  try {
    const rows = await prisma.$queryRaw<WeekendRow[]>`
      SELECT data, updated_at
      FROM weekend_state
      WHERE id = ${WEEKEND_ROW_ID}
    `;

    if (rows.length === 0) {
      res.status(404).json({ error: "État du week-end introuvable" });
      return;
    }

    const row = rows[0];
    res.json({ data: row.data, updated_at: row.updated_at });
  } catch (error) {
    // Railway doit afficher la cause Prisma réelle, pas seulement un 500 générique.
    console.error("GET /api/weekend — erreur Prisma :", error);
    if (!res.headersSent) res.status(500).json({ error: "Erreur interne du serveur" });
  }
}));

/** PUT /api/weekend — upsert de l'objet JSON complet, avec contrôle de version optionnel. */
router.put("/", asyncHandler(async (req, res) => {
  const data: unknown = req.body?.data;
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    res.status(400).json({ error: "Le corps doit contenir un objet JSON data" });
    return;
  }

  // Base de version attendue par le client (ISO timestamp) pour la concurrence optimiste.
  const baseUpdatedAt: unknown = req.body?.baseUpdatedAt;
  const hasBase = typeof baseUpdatedAt === "string" && baseUpdatedAt.length > 0;
  if (baseUpdatedAt !== undefined && !hasBase) {
    res.status(400).json({ error: "baseUpdatedAt doit être un timestamp ISO" });
    return;
  }

  try {
    if (hasBase) {
      // Écriture conditionnée à la version courante : si un autre client a écrit
      // entre-temps, ON CONFLICT ... WHERE ne matche pas → 0 ligne retournée → 409.
      // La comparison tronque des deux côtés à la milliseconde : PostgreSQL stocke
      // en microsecondes tandis que l'API sérialise les Date en millisecondes.
      const rows = await prisma.$queryRaw<WeekendRow[]>`
        INSERT INTO weekend_state (id, data, updated_at)
        VALUES (${WEEKEND_ROW_ID}, CAST(${JSON.stringify(data)} AS jsonb), now())
        ON CONFLICT (id) DO UPDATE
          SET data = EXCLUDED.data, updated_at = now()
          WHERE date_trunc('milliseconds', weekend_state.updated_at) =
                date_trunc('milliseconds', CAST(${baseUpdatedAt} AS timestamptz))
        RETURNING data, updated_at
      `;

      if (rows.length === 0) {
        // Conflit de version : returns l'état courant pour permettre la fusion.
        const current = await prisma.$queryRaw<WeekendRow[]>`
          SELECT data, updated_at
          FROM weekend_state
          WHERE id = ${WEEKEND_ROW_ID}
        `;
        res.status(409).json({
          error: "Conflit de version : l'état a été modifié ailleurs",
          current: current[0] ?? null,
        });
        return;
      }

      const row = rows[0];
      res.json({ data: row.data, updated_at: row.updated_at });
      return;
    }

    // Sans base de version, on n'autorise que la toute première création de la
    // ligne. Si l'état existe déjà, une écriture inconditionnée risque d'écraser
    // les modifications d'un autre participant (ancien client non mis à jour) :
    // on refuse avec 428 pour forcer un rechargement plutôt qu'une perte silencieuse.
    const existing = await prisma.$queryRaw<WeekendRow[]>`
      SELECT data, updated_at
      FROM weekend_state
      WHERE id = ${WEEKEND_ROW_ID}
    `;
    if (existing.length > 0) {
      res.status(428).json({
        error:
          "Version de base requise : cette page utilise une ancienne version. Rechargez la page (Ctrl+F5) pour obtenir le correctif.",
        current: existing[0],
      });
      return;
    }

    const rows = await prisma.$queryRaw<WeekendRow[]>`
      INSERT INTO weekend_state (id, data, updated_at)
      VALUES (${WEEKEND_ROW_ID}, CAST(${JSON.stringify(data)} AS jsonb), now())
      ON CONFLICT (id) DO UPDATE
        SET data = EXCLUDED.data, updated_at = now()
      RETURNING data, updated_at
    `;

    const row = rows[0];
    if (!row) throw new Error("Aucun état retourné après la sauvegarde Prisma");
    res.json({ data: row.data, updated_at: row.updated_at });
  } catch (error) {
    console.error("PUT /api/weekend — erreur Prisma :", error);
    if (!res.headersSent) res.status(500).json({ error: "Erreur interne du serveur" });
  }
}));

export default router;
