// ============================================================
// src/index.ts — Point d'entrée de l'API
//
// Ce fichier démarre le serveur Express et branche les routes.
// "Express" est un framework qui facilite la création d'API web :
// il reçoit les requêtes HTTP et appelle la bonne fonction selon l'URL.
//
// MYS-10 : serveur minimal pour servir le CRUD /items
// ============================================================

import express from "express";
import cors from "cors";
import { PrismaClient } from "@prisma/client";
import itemsRouter from "./routes/items";

const prisma = new PrismaClient();

// Création de l'application Express
const app = express();

// CORS : autorise le frontend à appeler l'API depuis un autre domaine.
// En local, le proxy Vite rend ça inutile, mais en prod le frontend
// (vercel.app) et l'API (railway.app) sont sur des domaines différents :
// sans CORS, le navigateur bloque les requêtes.
// FRONTEND_URL = variable d'env (ex: https://mystack.vercel.app)
const FRONTEND_URL = process.env.FRONTEND_URL || "*";
app.use(cors({ origin: FRONTEND_URL }));

// Middleware JSON
app.use(express.json());

// On branche les routes /items (définies dans routes/items.ts)
// Toutes les requêtes commençant par /items passeront par ce routeur
app.use("/items", itemsRouter);

// Route racine : simple message de bienvenue pour vérifier que l'API tourne
app.get("/", (_req, res) => {
  res.json({ message: "myStack API — MYS-10 CRUD + PostgreSQL", status: "ok" });
});

// Healthcheck utilisé par Railway (healthcheckPath) : teste VRAIMENT la BDD.
// GET / seul ne suffit pas (il répond même quand la BDD est down → faux positif).
// Si la BDD est injoignable, on renvoie 503 → Railway restart le service (ON_FAILURE).
app.get("/health", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: "ok", db: "ok" });
  } catch (err) {
    res.status(503).json({ status: "error", db: "down" });
  }
});

// Port d'écoute : lu dans .env, 3000 par défaut
const PORT = process.env.PORT || 3000;

// Démarrage du serveur : il écoute les requêtes sur le port choisi
app.listen(PORT, () => {
  console.log(`myStack API démarrée sur http://localhost:${PORT}`);
});
