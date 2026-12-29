// ============================================================
// src/index.ts — Point d'entrée de l'API
//
// Ce fichier démarre le serveur Express et branche les routes.
// "Express" est un framework qui facilite la création d'API web :
// il reçoit les requêtes HTTP et appelle la bonne fonction selon l'URL.
//
// MYS-10 : serveur minimal pour servir le CRUD /items
// ============================================================

import "./env";
import express from "express";
import cors from "cors";
import { prisma } from "./db";
import itemsRouter from "./routes/items";
import authRouter from "./routes/auth";
import weekendRouter from "./routes/weekend";
import etangRouter, { initEtangPersistence } from "./routes/etang";
import { asyncHandler, ensureSeedUsers, requireAuth } from "./auth";

import { metricsMiddleware, renderMetrics, dbUp, frontPageViewsTotal, ciSmokeSuccess, ciLastRunTimestamp, ciRunsTotal } from "./metrics";

import swaggerUi from "swagger-ui-express";

import { openApiSpec } from "./swagger";

// Création de l'application Express
const app = express();

// CORS : autorise le frontend à appeler l'API depuis un autre domaine.
// En local, le proxy Vite rend ça inutile, mais en prod le frontend
// (vercel.app) et l'API (railway.app) sont sur des domaines différents :
// sans CORS, le navigateur bloque les requêtes.
// FRONTEND_URL = variable d'env (ex: https://mystack.vercel.app)
const FRONTEND_URL = process.env.FRONTEND_URL || "*";
app.use(cors({ origin: FRONTEND_URL }));

// MYS-16 : middleware de métriques AVANT les routes (sinon les compteurs
// manqueront les requêtes). Il alimente le endpoint /metrics scrapé par Grafana.
app.use(metricsMiddleware);

// Routes publiques du week-end : parseur JSON spécifique (~1 Mo), montées
// AVANT l'authentification et avant le parseur JSON des routes existantes.
app.use("/api/weekend", express.json({ limit: "1mb" }), weekendRouter);

// Routes publiques du jeu « L'étang des princesses » : état persisté dans
// PostgreSQL/Supabase via Prisma, montées AVANT l'authentification.
app.use("/api/etang", express.json({ limit: "1mb" }), etangRouter);

// Middleware JSON des routes existantes (items, auth, etc.).
app.use(express.json());

// Routes d'authentification : /accounts, /auth/login, /auth/logout, /auth/me
app.use(authRouter);

// On branche les routes /items (définies dans routes/items.ts).
// PROTÉGÉES par requireAuth : un token bearer de session valide est
// exigé (Authorization: Bearer <token>) — vraies sessions utilisateur.
app.use("/items", asyncHandler(requireAuth), itemsRouter);

// Route racine : simple message de bienvenue pour vérifier que l'API tourne
app.get("/", (_req, res) => {
  res.json({ message: "myStack API — MYS-10 CRUD + PostgreSQL", status: "ok" });
});

// MYS-15 : spec OpenAPI auto-générée (swagger-jsdoc scanne les @openapi du code)
//   GET /openapi.json → JSON brut   |   GET /api-docs → Swagger UI
app.get("/openapi.json", (_req, res) => {
  res.json(openApiSpec);
});
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(openApiSpec));

// Healthcheck utilisé par Railway (healthcheckPath) : teste VRAIMENT la BDD.
// GET / seul ne suffit pas (il répond même quand la BDD est down → faux positif).
// Si la BDD est injoignable, on renvoie 503 → Railway restart le service (ON_FAILURE).
/**
 * @openapi
 * /health:
 *   get:
 *     tags: [Ops]
 *     summary: Healthcheck (teste la connexion à la BDD)
 *     responses:
 *       200:
 *         description: API + BDD OK
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status: { type: string, example: "ok" }
 *                 db: { type: string, example: "ok" }
 *       503:
 *         description: BDD injoignable
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 status: { type: string, example: "error" }
 *                 db: { type: string, example: "down" }
 */
app.get("/health", async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    dbUp.set(1); // MYS-16 : la jauge Grafana voit que la BDD répond
    res.json({ status: "ok", db: "ok" });
  } catch (err) {
    dbUp.set(0); // MYS-16 : alerte visuelle "mystack_db_up = 0" dans Grafana
    res.status(503).json({ status: "error", db: "down" });
  }
});

// MYS-16 : analytics minimal — le front envoie un beacon à chaque visite.
// Chemin volontairement neutre (/p/v) : les bloqueurs (uBlock...) filtrent
// les URLs contenant "analytics" et bloqueraient le beacon.
// 204 = succès sans contenu (le front n'attend pas de réponse).
/**
 * @openapi
 * /p/v:
 *   post:
 *     tags: [Ops]
 *     summary: Compte une visite du front (beacon, MYS-16)
 *     responses:
 *       204: { description: Visite comptabilisée }
 */
app.post("/p/v", (_req, res) => {
  frontPageViewsTotal.inc();
  res.status(204).end();
});

// MYS-16 : endpoint interne pour la CI — le workflow smoke-test.yml y POSTe
// le résultat des tests de confiance. Protégé par X-CI-Token (secret CI_TOKEN).
/**
 * @openapi
 * /ops/ci-result:
 *   post:
 *     tags: [Ops]
 *     summary: Reçoit le résultat des smoke tests CI (protégé par X-CI-Token)
 *     responses:
 *       204: { description: Résultat enregistré }
 *       401: { description: Token CI invalide }
 */
app.post("/ops/ci-result", asyncHandler(async (req, res) => {
  if (process.env.CI_TOKEN && req.headers["x-ci-token"] !== process.env.CI_TOKEN) {
    res.status(401).json({ error: "Token CI invalide" });
    return;
  }
  const success = req.body?.success === true;
  const ranAt = new Date();
  // Persister en BDD (ligne unique id=1) : survit aux redémarrages Railway,
  // contrairement aux compteurs prom-client qui sont en mémoire.
  await prisma.ciResult.upsert({
    where: { id: 1 },
    update: { success, ranAt },
    create: { id: 1, success, ranAt },
  });
  ciSmokeSuccess.set(success ? 1 : 0);
  ciLastRunTimestamp.set(Math.floor(ranAt.getTime() / 1000));
  ciRunsTotal.inc({ result: success ? "success" : "failure" });
  res.status(204).end();
}));

// Restaure les jauges CI depuis la BDD au boot (sinon elles restent à 0
// après un redémarrage Railway → dashboard Grafana affichait "ÉCHEC" + 1970).
async function restoreCiMetrics(): Promise<void> {
  try {
    const last = await prisma.ciResult.findUnique({ where: { id: 1 } });
    if (last) {
      ciSmokeSuccess.set(last.success ? 1 : 0);
      ciLastRunTimestamp.set(Math.floor(last.ranAt.getTime() / 1000));
      console.log(`Métriques CI restaurées : success=${last.success} ranAt=${last.ranAt.toISOString()}`);
    }
  } catch (err) {
    console.error("Restauration métriques CI échouée :", err);
  }
}

// MYS-16 : endpoint scrapé par Prometheus/Grafana (format texte Prometheus).
// Contient uniquement des compteurs de requêtes + métriques process :
// aucune donnée métier ni secret.
//
// Protection : si METRICS_TOKEN est définie (recommandé en prod, et EXIGÉ
// par l'intégration "Metrics Endpoint" de Grafana Cloud qui refuse un
// endpoint public), /metrics exige "Authorization: Bearer <METRICS_TOKEN>"
// et renvoie 401 + WWW-Authenticate sinon.
const METRICS_TOKEN = process.env.METRICS_TOKEN;

app.get("/metrics", async (req, res) => {
  if (METRICS_TOKEN) {
    const auth = req.headers.authorization || "";
    if (auth !== `Bearer ${METRICS_TOKEN}`) {
      res.set("WWW-Authenticate", 'Bearer realm="metrics"');
      res.status(401).send("Unauthorized");
      return;
    }
  }
  // MYS-16 : la jauge db_up est re-vérifiée À CHAQUE scrape (sinon elle reste
  // à 0 après un redémarrage tant que personne n'appelle /health → faux positif).
  try {
    await prisma.$queryRaw`SELECT 1`;
    dbUp.set(1);
  } catch {
    dbUp.set(0);
  }
  res.set("Content-Type", "text/plain; version=0.0.4; charset=utf-8");
  res.send(await renderMetrics());
});

// Middleware d'erreur GLOBAL (doit être déclaré APRÈS toutes les routes) :
// récupère les erreurs transmises via next(err) par asyncHandler et renvoie
// une réponse 500 JSON propre AU LIEU de laisser crasher le process Node.
app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  if (res.headersSent) return;
  const errorWithType = err as { type?: string };
  if (errorWithType.type === "entity.too.large") {
    res.status(413).json({ error: "Corps JSON trop volumineux (1 Mo maximum)" });
    return;
  }
  console.error("Erreur route :", err);
  res.status(500).json({ error: "Erreur interne du serveur" });
});

// Port d'écoute : lu dans .env, 3000 par défaut
const PORT = process.env.PORT || 3000;

// Démarrage du serveur : il écoute les requêtes sur le port choisi.
// Au boot, on s'assure que les comptes par défaut existent (seed)
// et on restaure les jauges CI depuis la BDD (survit aux redémarrages).
ensureSeedUsers()
  .catch((err) => console.error("Seed users échoué :", err))
  .finally(() => {
    restoreCiMetrics().finally(() => {
      // Restaure la partie avant d'accepter des requêtes /api/etang.
      initEtangPersistence().finally(() => {
        app.listen(PORT, () => {
          console.log(`myStack API démarrée sur http://localhost:${PORT}`);
        });
      });
    });
  });
