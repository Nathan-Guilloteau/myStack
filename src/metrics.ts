// ============================================================
// src/metrics.ts — Métriques Prometheus de l'API (MYS-16)
//
// Objectif : exposer un endpoint /metrics au format Prometheus
// pour que Grafana (via Prometheus) scrappe la prod et affiche :
//  - le nombre de requêtes HTTP par route/méthode
//  - la latence (histogramme, permet de calculer p50/p95/p99)
//  - le taux d'erreurs (codes 4xx/5xx)
//
// "prom-client" est la librairie de référence (gérée par Prometheus).
// ============================================================

import client from "prom-client";

// Registre global : toutes les métriques y sont enregistrées.
// On désactive les métriques par défaut du process si on veut alléger,
// mais on les garde : CPU/mémoire du conteneur Railway sont utiles.
export const register = new client.Registry();

client.collectDefaultMetrics({
  register,
  prefix: "mystack_nodejs_", // préfixe pour éviter les collisions
});

// --- Compteur de requêtes HTTP ---------------------------------------------
// Labels : method (GET/POST...), route (chemin normalisé, ex: /items/:id
// et PAS /items/42 → sinon explosion de cardinalité), status (200/404/500...)
export const httpRequestsTotal = new client.Counter({
  name: "mystack_http_requests_total",
  help: "Nombre total de requêtes HTTP traitées par l'API",
  labelNames: ["method", "route", "status"],
  registers: [register],
});

// --- Histogramme de latence -------------------------------------------------
// Buckets en secondes : adaptés à une petite API (la plupart < 1s)
export const httpRequestDurationSeconds = new client.Histogram({
  name: "mystack_http_request_duration_seconds",
  help: "Durée des requêtes HTTP en secondes (permet p50/p95/p99)",
  labelNames: ["method", "route", "status"],
  buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10],
  registers: [register],
});

// --- Compteur d'erreurs ------------------------------------------------------
export const httpErrorsTotal = new client.Counter({
  name: "mystack_http_errors_total",
  help: "Nombre de requêtes ayant renvoyé un code 4xx ou 5xx",
  labelNames: ["method", "route", "status"],
  registers: [register],
});

// --- Compteur de visites du front (analytics minimal, MYS-16) ---------------
// Le frontend envoie un beacon POST /analytics/pageview à chaque chargement.
export const frontPageViewsTotal = new client.Counter({
  name: "mystack_front_page_views_total",
  help: "Nombre de chargements de la page front (visites du site)",
  registers: [register],
});

// --- Métriques CI (tests de confiance, MYS-16) -------------------------------
// Le workflow GitHub Actions (smoke-test.yml) POSTe le résultat ici.
export const ciSmokeSuccess = new client.Gauge({
  name: "mystack_ci_smoke_success",
  help: "1 si le dernier run des smoke tests CI (toutes briques prod) a réussi, 0 sinon",
  registers: [register],
});
export const ciLastRunTimestamp = new client.Gauge({
  name: "mystack_ci_last_run_timestamp_seconds",
  help: "Timestamp Unix du dernier run CI de confiance",
  registers: [register],
});
export const ciRunsTotal = new client.Counter({
  name: "mystack_ci_runs_total",
  help: "Nombre de runs CI de confiance, par résultat",
  labelNames: ["result"],
  registers: [register],
});

// --- Jauge : connexions Prisma à la BDD --------------------------------------
// Proxy simple : on mesure la latence du dernier healthcheck BDD.
export const dbUp = new client.Gauge({
  name: "mystack_db_up",
  help: "1 si la dernière vérification de la BDD a réussi, 0 sinon",
  registers: [register],
});

/**
 * Middleware Express à brancher AVANT les routes :
 * il mesure la durée de chaque requête et incrémente les compteurs.
 *
 * La route est normalisée via req.route.path (ex: "/items/:id")
 * pour éviter une métrique par ID → sinon le nombre de séries exploserait.
 */
export function metricsMiddleware(
  req: import("express").Request,
  res: import("express").Response,
  next: import("express").NextFunction
): void {
  const end = httpRequestDurationSeconds.startTimer();

  res.on("finish", () => {
    // req.route n'existe que si une route a matché ; sinon "unmatched"
    const route =
      req.route && typeof req.route.path === "string"
        ? req.baseUrl + req.route.path
        : req.originalUrl.split("?")[0] || "unmatched";
    const labels = {
      method: req.method,
      route,
      status: String(res.statusCode),
    };

    httpRequestsTotal.inc(labels);
    end(labels);

    if (res.statusCode >= 400) {
      httpErrorsTotal.inc(labels);
    }
  });

  next();
}

/** Renvoie le contenu /metrics au format texte Prometheus. */
export async function renderMetrics(): Promise<string> {
  return register.metrics();
}
