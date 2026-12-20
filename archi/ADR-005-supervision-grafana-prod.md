# ADR-005 — Supervision de la prod avec Grafana Cloud (MYS-16)

- **Statut** : en production (20/12/2026)
- **US** : MYS-16 « Grafana connecté » (Jira : Terminé)

## Contexte

MYS-16 demandait une supervision **technique + fonctionnelle** de la prod myStack :
- technique : requêtes/s, latence, erreurs HTTP, état BDD, CPU/RAM du conteneur Railway
- fonctionnelle : volumétrie métier (items en base, créations dans le temps)

## Décision

| Choix | Décision | Pourquoi |
|---|---|---|
| Hébergement Grafana | **Grafana Cloud free tier** (`eloquentketchup2985.grafana.net`) | Gratuit permanent (10k séries/mois, suffisant ici), zéro ops, pas de SaaS à self-hoster. Alternative self-hosted sur Railway documentée dans `grafana/README.md` |
| Métriques API | **Scraping Prometheus** de `GET /metrics` (prom-client) toutes les 30s | Standard de l'écosystème ; dashboard provisionné dans `grafana/dashboards/mystack-prod.json` |
| Protection de `/metrics` | **Bearer token** (`METRICS_TOKEN` Railway) | Grafana Cloud refuse de scraper un endpoint public (test exige 401 + `WWW-Authenticate`) ; bonne pratique de toute façon |
| Métriques BDD | **Data source PostgreSQL directe** sur Supabase, rôle read-only `grafana_ro` | Pas besoin de Prometheus pour la volumétrie métier ; jamais la clé `postgres` |
| Connexion Supabase depuis Grafana | **Pooler 6543** + user `grafana_ro.<project-ref>` + policy RLS | Même leçons qu'ADR-004 : pas d'IPv6 côté Grafana Cloud (5432 direct → `network is unreachable`), pooler exige le tenant dans le username (sinon `ENOIDENTIFIER`) |
| RLS | Policy `grafana_ro_read_all ... FOR SELECT TO grafana_ro USING (true)` | Sans policy pour le rôle, RLS masque toutes les lignes (count = 0 malgré le GRANT SELECT) |

## Conséquences

- L'API expose `/metrics` (compteurs requêtes/erreurs, histogramme latence, jauge `mystack_db_up`, métriques process Node). Routes normalisées (`/items/:id`) pour éviter l'explosion de cardinalité.
- Dashboard « myStack — prod (MYS-16) » : panneaux Prometheus (db_up, req/s, p95, taux d'erreur %, CPU/RAM) + panneaux PostgreSQL (total items, créations/heure, taille table).
- Reproductible en local : `docker compose up -d` (postgres + prometheus + grafana:3001) + `npm run dev`. Provisionnement dans `grafana/provisioning/`, doc complète dans `grafana/README.md`.

## Pièges rencontrés (anti-récurrence)

1. **Endpoint /metrics public** → test Grafana Cloud échoue (« did not return a valid response ») : il faut un vrai 401 sans credentials.
2. **Host `db.*:5432` depuis un cloud** → toujours IPv6 only → `network is unreachable`. Utiliser le pooler `aws-1-eu-west-1.pooler.supabase.com:6543`.
3. **Pooler sans suffixe `. <project-ref>` dans le username** → `ENOIDENTIFIER`.
4. **RLS Supabase** : un GRANT SELECT ne suffit pas, il faut une policy pour le rôle.
5. **PDC (Private Data Source Connect)** : laisser en connexion directe pour une cible publique, sinon `network unreachable` via le tunnel.
