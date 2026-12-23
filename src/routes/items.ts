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
import { asyncHandler } from "../auth";

// Création du routeur Express (mini-application branchée sur /items)
const router = Router();

// GET /items — Liste tous les items
/**
 * @openapi
 * /items:
 *   get:
 *     tags: [Items]
 *     summary: Liste tous les items
 *     responses:
 *       200:
 *         description: Tableau de tous les items
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items: { $ref: '#/components/schemas/Item' }
 */
router.get("/", asyncHandler(async (_req: Request, res: Response) => {
  const items = await itemService.listItems();
  res.json(items); // 200 OK + tableau JSON
}));

// GET /items/:id — Détail d'un item
// ":id" est un paramètre d'URL, lu via req.params.id
/**
 * @openapi
 * /items/{id}:
 *   get:
 *     tags: [Items]
 *     summary: Détail d'un item
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200:
 *         description: L'item demandé
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Item' }
 *       404:
 *         description: Item introuvable
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 */
router.get("/:id", asyncHandler(async (req: Request, res: Response) => {
  const id = Number(req.params.id); // conversion string → number
  const item = await itemService.getItem(id);
  if (!item) {
    res.status(404).json({ error: `Item ${id} introuvable` });
    return;
  }
  res.json(item); // 200 OK
}));

// POST /items — Création d'un item
// Le corps de la requête (JSON) est dans req.body grâce au middleware express.json()
/**
 * @openapi
 * /items:
 *   post:
 *     tags: [Items]
 *     summary: Crée un item
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/ItemInput' }
 *     responses:
 *       201:
 *         description: Item créé
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Item' }
 *       400:
 *         description: Champ 'name' obligatoire manquant
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 */
router.post("/", asyncHandler(async (req: Request, res: Response) => {
  const { name, description } = req.body;
  // Validation minimale : le nom est obligatoire
  if (!name || typeof name !== "string") {
    res.status(400).json({ error: "Le champ 'name' est obligatoire" });
    return;
  }
  const item = await itemService.createItem({ name, description });
  res.status(201).json(item); // 201 Created (convention REST pour une création)
}));

// PUT /items/:id — Modification complète d'un item
/**
 * @openapi
 * /items/{id}:
 *   put:
 *     tags: [Items]
 *     summary: Modifie un item (remplacement complet)
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/ItemInput' }
 *     responses:
 *       200:
 *         description: Item modifié
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Item' }
 *       404:
 *         description: Item introuvable
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 */
router.put("/:id", asyncHandler(async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const { name, description } = req.body;
  const item = await itemService.updateItem(id, { name, description });
  if (!item) {
    res.status(404).json({ error: `Item ${id} introuvable` });
    return;
  }
  res.json(item); // 200 OK
}));

// DELETE /items/:id — Suppression d'un item
/**
 * @openapi
 * /items/{id}:
 *   delete:
 *     tags: [Items]
 *     summary: Supprime un item
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       204: { description: Supprimé (pas de contenu) }
 *       404:
 *         description: Item introuvable
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Error' }
 */
router.delete("/:id", asyncHandler(async (req: Request, res: Response) => {
  const id = Number(req.params.id);
  const deleted = await itemService.deleteItem(id);
  if (!deleted) {
    res.status(404).json({ error: `Item ${id} introuvable` });
    return;
  }
  res.status(204).send(); // 204 No Content (convention REST pour une suppression)
}));

export default router;
