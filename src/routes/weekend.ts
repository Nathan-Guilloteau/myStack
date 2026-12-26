// src/routes/weekend.ts — État partagé public de la page « Week-end au gîte ».
//
// Une seule ligne JSONB contient tout l'état collaboratif, couleurs comprises.
// Les routes sont montées AVANT l'authentification : aucun compte n'est requis.
// Les requêtes utilisent l'instance Prisma unique de src/db.ts, comme les autres
// routes du backend, afin de réutiliser sa connexion PostgreSQL existante.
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
    if (!res.headersSent) res.status(500).json({ error: "Erreur interne du serveur", detail: error instanceof Error ? error.message : String(error) });
  }
}));

/** PUT /api/weekend — upsert last-write-wins de l'objet JSON complet. */
router.put("/", asyncHandler(async (req, res) => {
  const data: unknown = req.body?.data;
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    res.status(400).json({ error: "Le corps doit contenir un objet JSON data" });
    return;
  }

  try {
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
    if (!res.headersSent) res.status(500).json({ error: "Erreur interne du serveur", detail: error instanceof Error ? error.message : String(error) });
  }
}));

export default router;
