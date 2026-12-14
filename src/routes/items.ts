// ============================================================
// src/routes/items.ts — Routes HTTP du CRUD /items
//
// Une "route" associe une méthode HTTP (GET, POST...) + une URL
// à une fonction qui traite la requête (req) et renvoie une réponse (res).
//
// Convention REST :
//   GET    /items      → liste
//   GET    /items/:id  → détail
//   POST   /items      → création
//   PUT    /items/:id  → modification
//   DELETE /items/:id  → suppression
//
// MYS-10 : ces 5 routes valident le CRUD complet sur la BDD
// ============================================================

import { Router, Request, Response } from "express";
import * as itemService from "../services/itemService";

// Création du routeur Express (mini-application branchée sur /items)
const router = Router();

// GET /items — Liste tous les items
router.get("/", async (_req: Request, res: Response) => {
  const items = await itemService.listItems();
  res.json(items); // 200 OK + tableau JSON
});

// GET /items/:id — Détail d'un item
// ":id" est un paramètre d'URL, lu via req.params.id
router.get("/:id", async (req: Request, res: Response) => {
  const id = Number(req.params.id); // conversion string → number
  const item = await itemService.getItem(id);
  if (!item) {
    res.status(404).json({ error: `Item ${id} introuvable` });
    return;
  }
  res.json(item); // 200 OK
});

// POST /items — Création d'un item
// Le corps de la requête (JSON) est dans req.body grâce au middleware express.json()
router.post("/", async (req: Request, res: Response) => {
  const { name, description } = req.body;
  // Validation minimale : le nom est obligatoire
  if (!name || typeof name !== "string") {
    res.status(400).json({ error: "Le champ 'name' est obligatoire" });
    return;
  }
  const item = await itemService.createItem({ name, description });
  res.status(201).json(item); // 201 Created (convention REST pour une création)
});

// PUT /items/:id — Modification complète d'un item
router.put("/:id", async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const { name, description } = req.body;
  const item = await itemService.updateItem(id, { name, description });
  if (!item) {
    res.status(404).json({ error: `Item ${id} introuvable` });
    return;
  }
  res.json(item); // 200 OK
});

// DELETE /items/:id — Suppression d'un item
router.delete("/:id", async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const deleted = await itemService.deleteItem(id);
  if (!deleted) {
    res.status(404).json({ error: `Item ${id} introuvable` });
    return;
  }
  res.status(204).send(); // 204 No Content (convention REST pour une suppression)
});

export default router;
