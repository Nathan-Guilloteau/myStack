# ADR-004 — Post-mortem : incident prod du 16/12/2026 (API down, 502 sur /items)

- **Statut** : accepté (16/12/2026)
- **Gravité** : prod down (front affichait « Impossible de charger les items »)

## Déroulé

1. Le front Vercel appelait bien l'API Railway (`VITE_API_URL` OK dans le bundle).
2. `GET /` répondait 200, mais `GET /items` renvoyait **502** en permanence.
3. Logs Supabase : `42P05 prepared statement "s0" already exists` en boucle.
4. Le smoke test CI (run 13) était **rouge** — non remarqué immédiatement.

## Causes racines

| # | Cause | Explication |
|---|---|---|
| 1 | **`DATABASE_URL` prod sur le pooler PgBouncer** (Supabase, port 6543, mode *transaction*) | Prisma utilise des prepared statements nommés (`s0`, `s1`…) ; PgBouncer en mode transaction les refuse → `42P05` → le process crash sur chaque requête BDD → 502. **Règle : Prisma + Supabase = URL de connexion DIRECTE (port 5432)**, jamais le pooler. |
| 2 | **Aucune migration appliquée au démarrage** | `railway.json` ne faisait que `prisma generate` au build ; si la table n'existe pas, `/items` plante aussi. |
| 3 | **Healthcheck insuffisant** | Railway ne surveillait rien (ou `/` qui répond même BDD down) → le crash passait inaperçu côté infra. |
| 4 | **Alerte non proactive** | Le smoke test CI détectait le down (run rouge) mais personne n'était notifié. |
| 5 | **Écart dev/prod non testé** | En local, Postgres tourne en direct (docker) → le bug pooler n'apparaît qu'en prod. |

## Corrections appliquées (16/12)

1. `railway.json` : `startCommand = "npm start"` — **ne PAS remettre `prisma migrate deploy` au boot** :
   le schema engine Prisma bloque contre le pooler (6543) → boot hang → 502 permanent (constaté 16/12).
   Les migrations se font hors boot (en local avec la direct URL, ou via `directUrl` dans schema.prisma).
2. `railway.json` : `healthcheckPath = "/health"` + route `GET /health` dans l'API qui fait `SELECT 1` via Prisma → 503 si BDD down → Railway restart auto.
3. `.github/workflows/smoke-test.yml` : sur échec, **ouverture automatique d'une issue GitHub** (labels `incident`, `prod`) → plus de run rouge ignoré.
4. Changement de `DATABASE_URL` côté Railway vers l'URL direct Supabase **5432** (action manuelle, secret non versionné).

## Règles pour éviter que ça se reproduise

- **Railway n'a pas d'egress IPv6** (confirmé par Railway, 16/12) et `db.<ref>.supabase.co` ne résout qu'en IPv6 → `P1001`. **Ne JAMAIS utiliser l'URL direct `db.*` depuis Railway** (sauf à activer l'IPv6 egress payant).
- **URL recommandée depuis Railway (définitive, 16/12 après incident) : pooler en mode TRANSACTION,
  port 6543, avec `pgbouncer=true`** (Prisma désactive alors les prepared statements → plus de `42P05`
  au recyclage de connexion), user qualifié `postgres.<ref>`, `connection_limit=1`, `sslmode=require` :
  `postgresql://postgres.mlwarpjcmknxgxhstfog:<MDP>@aws-1-eu-west-1.pooler.supabase.com:6543/postgres?pgbouncer=true&connection_limit=1&sslmode=require`
  - `sslmode=require` **obligatoire** : sans TLS pas de SNI → `ENOIDENTIFIER no tenant identifier provided`.
  - Mauvais mot de passe → `password authentication failed` (28P01), erreur distincte de ENOIDENTIFIER.
  - Le mode session (pooler:5432) marche un temps mais casse au recyclage de session (42P05) — éviter.
  - Ne JAMAIS utiliser `db.<ref>.supabase.co:5432` depuis Railway : pas d'egress IPv6 → `P1001`.
- Règle générale : Prisma + hébergeur sans IPv6 = pooler session 5432 ; Prisma + hébergeur avec IPv6 = direct `db.*:5432`.
- Toute variable d'env prod se configure dans Railway/Supabase, **jamais** dans le repo.
- Le healthcheck doit tester la dépendance critique (BDD), pas juste le process.
- Le smoke test CI est la barrière ; son échec ouvre une issue → quelqu'un est alerté.
- En cas de doute prod : `GET /health` d'abord, puis logs Railway, puis logs Supabase.
