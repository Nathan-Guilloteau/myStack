# myStack — API CRUD + PostgreSQL (MYS-10)

## Prérequis

- Node.js 22+ (`node --version`)
- Docker Desktop (pour PostgreSQL)

## Lancer le projet

```powershell
# 1. Installer les dépendances
npm install

# 2. Lancer PostgreSQL en arrière-plan
docker compose up -d

# 3. Créer la table dans la BDD (migration Prisma)
copy .env.example .env
npx prisma migrate dev --name init

# 4. Démarrer l'API en mode dev
npm run dev
```

## Tester l'API

| Méthode | URL | Description |
|---------|-----|-------------|
| GET | http://localhost:3000/items | Liste tous les items |
| GET | http://localhost:3000/items/:id | Détail d'un item |
| POST | http://localhost:3000/items | Crée un item `{name, description}` |
| PUT | http://localhost:3000/items/:id | Modifie un item |
| DELETE | http://localhost:3000/items/:id | Supprime un item |

## 🖥️ Frontend & maquettes

```powershell
cd frontend
npm install
npm run dev        # http://localhost:5173 (proxy /items → API :3000)
```

- **Maquettes haute fidélité** : Google Stitch, projet web « myStack » →
  https://stitch.withgoogle.com/projects/8530405126153670929 (13 écrans light/dark ×
  desktop/mobile + états loading/erreur). Flux : **Miro (wireframes) → Stitch (haute fidélité) → code**
  (ADR-001, ADR-003). Config MCP + piège V1/V2 dans [`stitch-setup.md`](https://github.com/Nathan-Guilloteau/mySquad/blob/main/stitch-setup.md) (repo privé **mySquad** — la partie agents Vibe vit là-bas).
- **IHM** : React 18 + Vite + TS + shadcn/ui, thèmes light/dark (dark par défaut via
  `prefers-color-scheme`, indigo dark `#818CF8`), desktop = table + modale `<dialog>` native,
  mobile = cartes + bottom sheet, skeletons shimmer, panneau d'erreur + « Réessayer ».

## 🚀 Déploiement prod & variables d'env

- Front : **Vercel** (`https://my-stack-nine.vercel.app`) — `VITE_API_URL` = URL de l'API Railway (build-time).
- API : **Railway** (`https://mystack-production-1fb2f452.up.railway.app`) — `DATABASE_URL` à configurer côté Railway (secret) :
  `postgresql://postgres.<PROJECT_REF>:<MDP>@aws-1-eu-west-1.pooler.supabase.com:6543/postgres?pgbouncer=true&connection_limit=1&sslmode=require`
  ⚠️ Règles (incident du 16/12, voir [`archi/ADR-004`](archi/ADR-004-incident-prod-bdd-16dec.md)) : jamais l'URL direct `db.*` depuis Railway (pas d'IPv6 → P1001), jamais `migrate deploy` au boot contre le pooler (boot hang → 502), `sslmode=require` obligatoire (SNI), mot de passe percent-encodé si caractères spéciaux.
- BDD : **Supabase** PostgreSQL. Healthcheck API : `GET /health` (teste la BDD).

## 📊 Supervision prod (Grafana — MYS-16)

- **Grafana Cloud free** : `https://eloquentketchup2985.grafana.net` — scrape `GET /metrics` de l'API Railway toutes les 30s (bearer token `METRICS_TOKEN`) + data source PostgreSQL read-only (`grafana_ro` sur le pooler Supabase 6543, policy RLS dédiée).
- Dashboard « **myStack — prod (MYS-16)** » : supervision technique (req/s, latence p95, taux d'erreurs 4xx/5xx, `db_up`, CPU/RAM) + fonctionnelle (total items, créations/heure, taille table).
- Détails, pièges et runbook : [`archi/ADR-005`](archi/ADR-005-supervision-grafana-prod.md) et [`grafana/README.md`](grafana/README.md). En local : `docker compose up -d` (ajoute prometheus:9090 + grafana:3001).

## 🏗️ Architecture (Structure C4)

L'architecture technique est documentée avec le **modèle C4** (Structurizr) dans [`archi/structure-c4.dsl`](archi/structure-c4.dsl) :

- **Context** — myStack dans son environnement (acteurs, systèmes externes)
- **Containers** — Frontend React/shadcn/ui, API Express/Prisma, PostgreSQL, CI/CD GitHub Actions
- **Components** — internes de l'API (routes, services, Prisma) et du frontend (App, api, maquettes, ui)

Ouvrir : https://structurizr.com → Import du DSL, ou self-hosted via Docker (voir [`archi/README.md`](archi/README.md)). Export PNG/SVG/PDF imprimable A3. Mise à jour par PR sur le fichier `.dsl`. Voir MYS-25.
