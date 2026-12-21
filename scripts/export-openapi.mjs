// ============================================================
// scripts/export-openapi.mjs — Exporte la spec OpenAPI en openapi.json (MYS-15)
//
// Usage (depuis la racine du repo, après `npm run build`) :
//   NODE_ENV=production node scripts/export-openapi.mjs
//
// La spec est générée depuis les commentaires @openapi du code compilé
// (dist/), donc toujours à jour des routes. Le fichier openapi.json est
// commité automatiquement par le workflow .github/workflows/openapi-export.yml
// ============================================================

import { writeFileSync } from "node:fs";

process.env.NODE_ENV = "production"; // swagger.ts scanne alors dist/**/*.js

const { openApiSpec } = await import("../dist/swagger.js");

writeFileSync("openapi.json", JSON.stringify(openApiSpec, null, 2) + "\n");

const paths = Object.keys(openApiSpec.paths ?? {});
console.log(`✅ openapi.json généré — ${openApiSpec.openapi} — ${paths.length} paths : ${paths.join(", ")}`);
