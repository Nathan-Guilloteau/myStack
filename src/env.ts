// src/env.ts — Charge le .env local avant les clients PostgreSQL.
//
// Node 22+ fournit process.loadEnvFile. Les variables déjà présentes dans
// l'environnement ne sont pas écrasées ; en production, Railway les fournit.
// ============================================================

try {
  if (typeof process.loadEnvFile === "function") {
    process.loadEnvFile();
  }
} catch {
  // Si le fichier est absent, les variables d'environnement restent utilisables.
}
