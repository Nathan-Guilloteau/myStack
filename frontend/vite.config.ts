// ============================================================
// frontend/vite.config.ts — Configuration de Vite (bundler frontend)
//
// Vite sert l'IHM en dev sur le port 5173.
// Le "proxy" redirige les appels /items vers l'API backend
// (localhost:3000) : comme ça, le navigateur appelle /items en
// relatif, et c'est Vite qui forward au bon serveur.
// → Ça évite les problèmes de CORS (Cross-Origin) entre les deux ports.
// ============================================================

import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      // Toutes les requêtes commençant par /items vont vers l'API
      "/items": {
        target: "http://localhost:3000",
        changeOrigin: true,
      },
    },
  },
});
