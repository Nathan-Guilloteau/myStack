// ============================================================
// src/swagger.ts — Génération automatique de la spec OpenAPI (MYS-15)
//
// swagger-jsdoc scanne les commentaires /** @openapi ... *\/ présents
// dans les fichiers de routes (voir src/routes/items.ts) et produit
// le JSON OpenAPI. La spec est donc TOUJOURS à jour du code :
// on documente une route = on écrit son bloc @openapi à côté.
//
// Exposition :
//   GET /openapi.json  → la spec OpenAPI (JSON brut)
//   GET /api-docs      → Swagger UI (teste les endpoints dans le navigateur)
// ============================================================

import swaggerJsdoc from "swagger-jsdoc";

export const openApiDefinition = {
  openapi: "3.0.3",
  info: {
    title: "myStack API",
    version: "1.0.0",
    description:
      "API REST de myStack (CRUD items + supervision). Spec auto-générée depuis les commentaires @openapi du code (swagger-jsdoc).",
  },
  servers: [
    { url: "http://localhost:3000", description: "Dev local" },
    {
      url: "https://mystack-production-1fb2f452.up.railway.app",
      description: "Production (Railway)",
    },
  ],
  tags: [
    { name: "Items", description: "CRUD des items (MYS-10)" },
    { name: "Ops", description: "Healthcheck, métriques, analytics (MYS-16)" },
  ],
  components: {
    schemas: {
      Item: {
        type: "object",
        required: ["id", "name", "createdAt", "updatedAt"],
        properties: {
          id: { type: "integer", example: 1 },
          name: { type: "string", example: "Mon item" },
          description: { type: "string", nullable: true, example: "Détail optionnel" },
          createdAt: { type: "string", format: "date-time" },
          updatedAt: { type: "string", format: "date-time" },
        },
      },
      ItemInput: {
        type: "object",
        required: ["name"],
        properties: {
          name: { type: "string", example: "Mon item" },
          description: { type: "string", nullable: true, example: "Détail optionnel" },
        },
      },
      Error: {
        type: "object",
        properties: { error: { type: "string", example: "Item 99 introuvable" } },
      },
    },
  },
};

// "apis" = fichiers scannés pour trouver les blocs @openapi.
// En dev (ts-node) : src/**/*.ts — en prod (dist) : dist/**/*.js.
const apis =
  process.env.NODE_ENV === "production"
    ? ["./dist/routes/*.js", "./dist/index.js"]
    : ["./src/routes/*.ts", "./src/index.ts"];

export const openApiSpec = swaggerJsdoc({ definition: openApiDefinition, apis });
