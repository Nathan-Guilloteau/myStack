# 📊 Grafana — supervision de myStack (MYS-16)

Grafana affiche deux familles de métriques :

| Famille | Source | Exemples |
|---|---|---|
| **Technique** | Endpoint `/metrics` de l'API (Prometheus, via `prom-client`) | requêtes/s, latence p95, taux d'erreurs 4xx/5xx, `db_up`, CPU/RAM du process Node |
| **Fonctionnelle** | BDD Supabase (PostgreSQL, lecture seule) | nombre total d'items, items créés par heure, taille de la table |

## 🏠 Lancer en local

```bash
docker compose up -d        # postgres + prometheus + grafana
npm run dev                 # l'API expose /metrics sur localhost:3000
```

- Grafana : http://localhost:3001 (admin / admin — local uniquement)
- Prometheus : http://localhost:9090 (vérifie que la cible `mystack-api` est UP)
- Dashboard « myStack — prod (MYS-16) » est provisionné automatiquement depuis `grafana/dashboards/mystack-prod.json`

## 🌐 Mettre Grafana sur la prod en ligne — 2 options

### Option A — Grafana Cloud (recommandé, zéro ops)

1. Crée un compte gratuit sur https://grafana.com (grafana Cloud free tier : 10k séries de métriques, 50 Go de logs — suffisant ici).
2. Dans Grafana Cloud : **Connections → Add connection → Prometheus**, puis configure le scraping de l'API prod :
   - URL scrapée : `https://mystack-production-1fb2f452.up.railway.app/metrics`
   - intervalle : 15s
3. Ajoute la data source **PostgreSQL** pointant vers Supabase (voir ci-dessous).
4. Importe le dashboard : **Dashboards → Import → upload `grafana/dashboards/mystack-prod.json`** (les data sources sont référencées par nom : « Prometheus » et « Supabase PostgreSQL »).

> L'API doit être redéployée sur Railway avec le code de cette branche pour exposer `/metrics` (push sur GitHub → Railway rebuild auto).

### Option B — Grafana self-hosted sur Railway

Ajoute un service Railway (Deploy from Docker image) :

- **Image** : `grafana/grafana:latest`
- **Variables** : `GF_SECURITY_ADMIN_USER`, `GF_SECURITY_ADMIN_PASSWORD` (fort !), `GF_SERVER_ROOT_URL=https://<service>.up.railway.app`
- Monte/attache le dossier `grafana/provisioning` (datasources) et importe le dashboard JSON.
- Option B+ : ajoute aussi un service `prom/prometheus:latest` avec `grafana/prometheus.yml` (cible = URL Railway de l'API, scheme https), et `PROMETHEUS_URL=http://prometheus:9090` côté Grafana.

## 🔐 Data source PostgreSQL (lecture seule, obligatoire)

Ne connecte JAMAIS Grafana avec l'utilisateur `postgres` complet. Crée un rôle dédié sur Supabase :

```sql
CREATE ROLE grafana_ro LOGIN PASSWORD '<mot de passe dédié>';
GRANT CONNECT ON DATABASE postgres TO grafana_ro;
GRANT USAGE ON SCHEMA public TO grafana_ro;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO grafana_ro;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT ON TABLES TO grafana_ro;
```

Puis variables d'env (Jamais en dur dans le repo) :

```bash
SUPABASE_DB_HOST=db.<project-ref>.supabase.co
SUPABASE_DB_PORT=6543            # pooler Supabase (pgbouncer)
SUPABASE_DB_USER=grafana_ro
SUPABASE_DB_PASSWORD=<mot de passe dédié>
```

⚠️ Le pooler 6543 (pgbouncer, mode transaction) peut poser problème aux requêtes préparées de Grafana → si erreur, pointe sur le port **5432** (connexion directe) avec `sslmode=require`.

## 📁 Arborescence

```
grafana/
├── README.md                          ← ce fichier
├── prometheus.yml                     ← cibles de scraping (/metrics de l'API)
├── provisioning/
│   ├── datasources/datasources.yml    ← Prometheus + PostgreSQL (auto)
│   └── dashboards/dashboards.yml      ← charge les dashboards du dossier ci-dessous
└── dashboards/
    └── mystack-prod.json              ← dashboard prod (technique + fonctionnel)
```

## 🔒 Sécurité

- `/metrics` n'expose que des compteurs (routes normalisées `/items/:id`, jamais d'ID brut) et des métriques process : **aucune donnée métier, aucun secret**.
- En prod, change le mot de passe admin Grafana et restreins l'accès (Grafana Cloud gère ça nativement).
