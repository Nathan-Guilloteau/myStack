# ADR-004 — Post-mortem : incident prod du 16/12/2026 (API down, 502 sur /items)

- **Statut** : résolu (16/12/2026, ~21h50) — prod vérifiée : `/health` 200, CRUD POST/GET/DELETE OK
- **Gravité** : prod down (front affichait « Impossible de charger les items »)

## Déroulé

1. Le front Vercel appelait bien l'API Railway (`VITE_API_URL` OK dans le bundle) — front hors cause.
2. `GET /` répondait 200, mais `GET /items` renvoyait **502** en permanence.
3. Logs Supabase : `42P05 prepared statement "s0" already exists` (pooler mode transaction vs Prisma).
4. Smoke test CI rouge (run 13) non remarqué immédiatement.
5. Tentatives de fix en chaîne : URL direct `db.*:5432` → `P1001` (Railway sans egress IPv6, `db.*` ne résout qu'en IPv6) ;
   pooler:5432 sans user qualifié → `ENOIDENTIFIER` (pooler multi-tenant exige `postgres.<ref>` + SNI/SSL) ;
   puis `migrate deploy` au boot contre le pooler → **boot hang** (cause du 502 final).

## Causes racines

| # | Cause | Explication |
|---|---|---|
| 1 | **Pooler 6543 en mode transaction + prepared statements Prisma** | `42P05` au recyclage de connexion → crash sur chaque requête BDD. Fix : `pgbouncer=true` (Prisma désactive les prepared statements). |
| 2 | **Railway sans egress IPv6** | `db.<ref>.supabase.co` ne résout qu'en IPv6 → `P1001`. Ne jamais utiliser l'URL direct depuis Railway. |
| 3 | **Pooler multi-tenant sans tenant/SNI** | user `postgres` seul ou pas de TLS → `ENOIDENTIFIER`. Fix : user `postgres.<ref>` + `sslmode=require`. |
| 4 | **`prisma migrate deploy` au boot contre le pooler** | Le schema engine bloque → boot hang → 502 permanent (cause du down final). Fix : `startCommand = "npm start"`. |
| 5 | **Healthcheck insuffisant** | `/` répondait 200 même BDD down. Fix : `GET /health` (SELECT 1) + `healthcheckPath`. |
| 6 | **Alerte non proactive** | Run CI rouge ignoré. Fix : issue GitHub auto sur échec du smoke test. |
| 7 | **Écart dev/prod** | En local Postgres est en direct (docker) → les bugs pooler n'apparaissent qu'en prod. |

## Corrections appliquées (16/12)

1. `railway.json` : `startCommand = "npm start"` (commit `9252752`) — **ne jamais remettre `migrate deploy` au boot** contre le pooler ; migrer hors boot (local / `directUrl`).
2. `railway.json` : `healthcheckPath = "/health"` + route `GET /health` (`SELECT 1` via Prisma, 503 si BDD down) → restart auto + garde le projet Supabase free réveillé (commit `9bdbe75`).
3. `.github/workflows/smoke-test.yml` : issue GitHub auto (labels `incident`, `prod`) si smoke test rouge (commit `9bdbe75`).
4. `DATABASE_URL` Railway (secret, non versionné) — **config définitive** :
   `postgresql://postgres.mlwarpjcmknxgxhstfog:<MDP>@aws-1-eu-west-1.pooler.supabase.com:6543/postgres?pgbouncer=true&connection_limit=1&sslmode=require`

## Règles anti-récurrence

- Depuis Railway : **toujours le pooler** `aws-1-eu-west-1.pooler.supabase.com:6543` + `?pgbouncer=true&connection_limit=1&sslmode=require`, user `postgres.<project_ref>`. Jamais `db.*` (IPv6), jamais le pooler:5432 session (casse au recyclage).
- Mauvais mot de passe = `password authentication failed` (28P01), distinct de `ENOIDENTIFIER`.
- Mot de passe avec caractères spéciaux → percent-encoder dans l'URL. Jamais de secret dans le repo ni dans le chat (rotater si exposé).
- Variables d'env prod = Railway/Supabase uniquement. Healthcheck = tester la BDD, pas le process.
- En cas de doute prod : `GET /health` → logs Railway (Deploy logs, pas HTTP logs) → logs Supabase.
