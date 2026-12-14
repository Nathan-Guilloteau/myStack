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
import itemsRouter from "./routes/items";

// Création de l'application Express
// C'est l'objet central qui gère toutes les requêtes entrantes
const app = express();

// Middleware : permet de lire le corps des requêtes en JSON
// Sans ça, req.body serait undefined quand on fait un POST avec du JSON
app.use(express.json());

// On branche les routes /items (définies dans routes/items.ts)
// Toutes les requêtes commençant par /items passeront par ce routeur
app.use("/items", itemsRouter);

// Route racine : simple message de bienvenue pour vérifier que l'API tourne
app.get("/", (_req, res) => {
  res.json({ message: "myStack API — MYS-10 CRUD + PostgreSQL", status: "ok" });
});

// Port d'écoute : lu dans .env, 3000 par défaut
const PORT = process.env.PORT || 3000;

// Démarrage du serveur : il écoute les requêtes sur le port choisi
app.listen(PORT, () => {
  console.log(`myStack API démarrée sur http://localhost:${PORT}`);
});
