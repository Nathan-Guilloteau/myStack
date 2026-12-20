# ADR-002 — Grandes étapes du projet myStack (journal d'architecture)

- **Statut** : informatif (16/12/2026)
- **Source** : historique Git (`git log`) + boards Miro/Jira

## Contexte

myStack est parti d'un dépôt quasi vide ("My stack is online", 11/12/2026) pour devenir une
application full-stack CRUD en production, documentée et outillée. Cet ADR fige les grandes
étapes pour s'y retrouver quand on reprend le projet.

## Grandes étapes (chronologie réelle)

| Date | Étape | Détail |
|---|---|---|
| 11/12 | **Lancement** | Dépôt GitHub créé, "My stack is online" |
| 14/12 | **Équipe d'agents Vibe** | `vibe-agents/` : Archy (architecte), Popy (PO), Davy (lead dev), Daisy (UIX) + `miro-to-jira.ps1` (USM Miro → EPICs/Stories Jira via API REST) |
| 14/12 | **MYS-10 — CRUD + PostgreSQL** | API Express + Prisma + routes `/items`, docker-compose (PostgreSQL local), PR #1 mergée |
| 14/12 | **MYS-17 — IHM React** | Frontend Vite + React + TypeScript : liste + formulaire CRUD, proxy `/items` → API :3000, shadcn/ui |
| 14/12 | **MYS-21/22 — Prépa prod** | `VITE_API_URL` côté front, CORS côté API, `railway.json` (build avec `prisma generate` avant `tsc`) |
| 14/12 | **MYS-13 — Smoke tests CI** | Workflow GitHub Actions à chaque push : API Railway + BDD Supabase + CRUD + frontend Vercel |
| 16/12 | **MYS-7 / MYS-25 — Maquettes & archi** | Maquettes A/B/C (Miro + plugin Figma + `Maquettes.tsx`), Structure C4 (Structurizr) : 4 vues (containers, composants API, composants frontend, déploiement prod) |
| 16/12 | **Archi as code automatisée** | `archi/export-diagrams.ps1` → exports SVG/HTML dans le repo, liens raw GitHub toujours à jour ; règle fin de session Archy (MAJ DSL + export + push auto) |
| 16/12 | **ADR-001** | Miro = wireframes, Stitch = haute fidélité |
| 16/12 | **MYS-7 — Maquettes Stitch livrées** | Projet web `8530405126153670929` (DESIGN_V2) : 13 écrans light/dark × desktop/mobile + loading/erreur, générés via endpoint MCP **V2** (`/mcp/v2`) ; piège V1 (`Precondition check failed`) documenté dans `vibe-agents/stitch-setup.md` |
| 16/12 | **MYS-17 — IHM refondue selon Stitch** | Commit `9a29861` : tokens DESIGN.md en CSS light/dark, dark par défaut (`prefers-color-scheme`), desktop (table+modale `<dialog>` natif) / mobile (cartes+bottom sheet), skeletons, erreur+retry. Décisions figées dans **ADR-003** |
| 16/12 | **MYS-7 — Ticket Jira fermé** | Maquettes validées visuellement par Nathan → statut « Terminé » (commentaire de clôture id 10005, lien ADR-001, ADR-003) |
| 16/12 | **Incident prod résolu** | API 502 sur /items → causes : pooler 6543+Prisma (`42P05`), pas d'IPv6 Railway (`P1001` sur `db.*`), `migrate deploy` au boot qui bloque contre le pooler. Fix : `npm start` seul, `/health` + healthcheck, issue auto CI, `DATABASE_URL` = pooler 6543 `pgbouncer=true&sslmode=require` user `postgres.<ref>`. Prod re-vérifiée 21h50 (CRUD OK). Voir **ADR-004** |
| 17/12 | **MYS-16 — Supervision Grafana en prod** | `/metrics` (prom-client) + bearer token, Grafana Cloud free, scrape 30s, data source PostgreSQL read-only (`grafana_ro` + policy RLS), dashboard « myStack — prod ». Voir **ADR-005** |

## Décision (structure retenue)

- **Stack** : frontend React 18 + Vite + TS + shadcn/ui (Vercel) · API Express + TS + Prisma (Railway) · PostgreSQL (Supabase) · CI GitHub Actions
- **Méthode** : USM sur Miro → stories Jira → code par Davy ; archi C4 en DSL versionné (`archi/structure-c4.dsl`) ; décisions en ADR (`archi/ADR-*.md`)
- **Déploiement** : Vercel (front) / Railway (API) / Supabase (BDD), smoke tests à chaque push

## Conséquences

- Toute l'architecture est reproductible depuis le repo (code + DSL + ADR + scripts).
- Les schémas C4 en ligne (raw GitHub) sont la doc vivante ; Archy les régénère en fin de session.
- Prochaines étapes ouvertes : colonne `category` dédiée dans Prisma, maquettes des erreurs d'écriture (POST/PUT/DELETE), MYS-11 (chat IA branché BDD) à affiner. (Grafana prod fait le 17/12 — voir ADR-005)
