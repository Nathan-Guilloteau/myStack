// src/routes/weekend.ts — État partagé public de la page « Week-end au gîte ».
//
// Une seule ligne JSONB contient tout l'état collaboratif, couleurs comprises.
// Ces routes sont monteées AVANT l'authentification : aucun compte n'est requis.
// ============================================================

import { Router } from "express";
import { Pool } from "pg";

import { asyncHandler } from "../auth";

const router = Router();
const WEEKEND_ROW_ID = "main";

// Le pooler Supabase utilisé par myStack accepte une connexion unique.
// La connexion n'est ouverte qu'au premier appel à la base.
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 1,
});

interface WeekendRow {
  data: unknown;
  updated_at: Date;
}

/** GET /api/weekend — retourne l'état courant ou 404 s'il n'existe pas encore. */
router.get("/", asyncHandler(async (_req, res) => {
  const result = await pool.query<WeekendRow>(
    "SELECT data, updated_at FROM weekend_state WHERE id = $1",
    [WEEKEND_ROW_ID],
  );

  if (result.rows.length === 0) {
    res.status(404).json({ error: "État du week-end introuvable" });
    return;
  }

  const row = result.rows[0];
  res.json({ data: row.data, updated_at: row.updated_at });
}));

/** PUT /api/weekend — upsert last-write-wins de l'objet JSON complet. */
router.put("/", asyncHandler(async (req, res) => {
  const data: unknown = req.body?.data;
  if (!data || typeof data !== "object" || Array.isArray(data)) {
    res.status(400).json({ error: "Le corps doit contenir un objet JSON data" });
    return;
  }

  const result = await pool.query<WeekendRow>(
    `INSERT INTO weekend_state (id, data, updated_at)
     VALUES ($1, $2::jsonb, now())
     ON CONFLICT (id) DO UPDATE
       SET data = EXCLUDED.data, updated_at = now()
     RETURNING data, updated_at`,
    [WEEKEND_ROW_ID, JSON.stringify(data)],
  );

  const row = result.rows[0];
  res.json({ data: row.data, updated_at: row.updated_at });
}));

export default router;
