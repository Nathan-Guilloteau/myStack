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
import path from "path";
import { fileURLToPath } from "url";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(path.dirname(fileURLToPath(import.meta.url)), "./src"),
    },
  },
  server: {
    port: 5173,
    proxy: {
      // Toutes les requêtes commençant par /items vont vers l'API
      "/items": {
        target: "http://localhost:3000",
        changeOrigin: true,
      },
      // Auth : comptes + login/logout/me
      "/accounts": {
        target: "http://localhost:3000",
        changeOrigin: true,
      },
      "/auth": {
        target: "http://localhost:3000",
        changeOrigin: true,
      },
      // API publique du week-end : même configuration que les autres routes API
      "/api": {
        target: "http://localhost:3000",
        changeOrigin: true,
      },
      // Beacon de visite (MYS-16) : même origine en prod via rewrite Vercel
      "/p/v": {
        target: "http://localhost:3000",
        changeOrigin: true,
      },
    },
  },
});
