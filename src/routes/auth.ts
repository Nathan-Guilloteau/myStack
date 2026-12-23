// ============================================================
// src/routes/auth.ts — Routes d'authentification.
//
//  GET  /accounts        → liste des profils (id, name) pour l'écran
//                          de connexion (sans aucun hash).
//  POST /auth/login      → { accountId, pin } → vérifie le PIN,
//                          crée une session, renvoie { token, user }.
//                          401 si le code est incorrect.
//  POST /auth/logout     → (Bearer) supprime la session → 204.
//  GET  /auth/me         → (Bearer) renvoie l'utilisateur courant,
//                          401 si la session est invalide/expirée.
// ============================================================

import { Router } from "express";
import { PrismaClient } from "@prisma/client";

import { asyncHandler, createSession, deleteSession, userForToken, verifyPin } from "../auth";

const prisma = new PrismaClient();
const router = Router();

// ------------------------------------------------------------
// GET /accounts — profils sélectionnables (écran de connexion)
// ------------------------------------------------------------
router.get("/accounts", asyncHandler(async (_req, res) => {
  const users = await prisma.user.findMany({
    orderBy: { id: "asc" },
    select: { id: true, name: true }, // jamais le pinHash
  });
  res.json(users);
}));

// ------------------------------------------------------------
// POST /auth/login — vérifie le PIN et ouvre une session
// ------------------------------------------------------------
router.post("/auth/login", asyncHandler(async (req, res) => {
  const { accountId, pin } = req.body ?? {};
  if (typeof accountId !== "number" || typeof pin !== "string" || !/^\d{4}$/.test(pin)) {
    res.status(400).json({ error: "Requête invalide (accountId + PIN 4 chiffres attendus)" });
    return;
  }

  const user = await prisma.user.findUnique({ where: { id: accountId } });
  if (!user || !verifyPin(pin, user.pinHash)) {
    res.status(401).json({ error: "Code incorrect" });
    return;
  }

  const token = await createSession(user.id);
  res.json({ token, user: { id: user.id, name: user.name } });
}));

// ------------------------------------------------------------
// POST /auth/logout — ferme la session courante
// ------------------------------------------------------------
router.post("/auth/logout", asyncHandler(async (req, res) => {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (token) await deleteSession(token);
  res.status(204).end();
}));

// ------------------------------------------------------------
// GET /auth/me — utilisateur de la session courante
// ------------------------------------------------------------
router.get("/auth/me", asyncHandler(async (req, res) => {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  const user = token ? await userForToken(token) : null;
  if (!user) {
    res.status(401).json({ error: "Session invalide ou expirée" });
    return;
  }
  res.json({ user: { id: user.id, name: user.name } });
}));

export default router;
