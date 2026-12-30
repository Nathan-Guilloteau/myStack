# AGENTS.md — myStack

API Express + Prisma/PostgreSQL (backend `src/`) et frontend React/Vite (`frontend/`).
Déploiement : backend Railway, frontend Vercel (push sur `main` = auto-déploiement des deux).

## État collaboratif « Week-end au gîte » (`/weekend`)

L'état partagé vit dans la table `weekend_state` (une ligne singleton `id = 'main'`, JSONB).
Les routes sont dans `src/routes/weekend.ts`, montées AVANT l'authentification.

**Règles de concurrence (incident du 30/12/2026, ne pas régresser) :**
- Le PUT accepte `baseUpdatedAt` : écriture conditionnée à la version courante, sinon 409 avec
  l'état courant (`current`). Sans base et ligne existante → 428 (refus, jamais de last-write-wins).
- La comparaison de version tronque des DEUX côtés à la milliseconde (`date_trunc`) :
  PostgreSQL stocke en microsecondes, l'API sérialise en millisecondes.
- Frontend : `frontend/src/weekend/merge.ts` implémente le three-way merge (entités par `id`,
  champs, ensembles de noms). `useWeekendRemoteData.ts` track la version de base et retry avec
  fusion sur 409/428. Sauvegarde forcée sur `beforeunload` (keepalive) et `visibilitychange`.
- Toute nouvelle feature collaborative DOIT suivre ce pattern (voir `~/.vibe/AGENTS.md`).

## L'étang des princesses (`/etangdesgrenouilles`)

État de partie persisté dans la table Prisma `EtangGameState` (ligne singleton `id = 1`),
géré par `src/etangStore.ts` et `src/routes/etang.ts`. Rôles secrets et token admin côté serveur.
Le profil et le carnet « Mon enquête » restent dans le localStorage de l'appareil.
