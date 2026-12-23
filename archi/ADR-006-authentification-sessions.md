# ADR-006 — Authentification par PIN + sessions persistantes (MYS-24)

- **Statut** : en production (23/12/2026)
- **US** : MYS-24 « Auth & écran de connexion » (board Miro : Terminé)

## Contexte

L'application myStack devait passer d'un CRUD sans auth à une vraie application multi-utilisateurs :
- chacun de ses comptes (Nathan, Mélanie) a son propre PIN à 4 chiffres ;
- la session doit survivre au rechargement de la page (pas de re-login à chaque visite) ;
- l'écran de connexion doit être fidèle aux maquettes Google Stitch (pavé numérique, profils colorés) ;
- les routes `/items` doivent être protégées (401 sans session valide).

## Décision

| Choix | Décision | Pourquoi |
|---|---|---|
| Hash du PIN | **scrypt + salt aléatoire** (crypto natif Node, zéro dépendance) | Standard recommandé pour les mots de passe/PIN ; format stocké `scrypt$<salt hex>$<hash hex>` ; le PIN n'apparaît jamais en clair en base |
| Sessions | **Token aléatoire 32 octets hex** persisté en table `Session` avec expiration 7 jours | Session révocable côté serveur (logout = DELETE) ; pas de JWT à gérer (pas de refresh token nécessaire pour 2 utilisateurs) |
| Transport du token | **Header `Authorization: Bearer <token>`** + `localStorage` côté front | Simple, standard ; le token n'est jamais dans une URL (pas de fuite dans les logs) |
| Seed des comptes | **Auto au boot** (`ensureSeedUsers`) si table `User` vide | Les comptes Nathan/Mélanie sont créés au premier démarrage ; PIN initial via env `SEED_PIN` (défaut `0000`) |
| Changement de PIN | **Script `scripts/set-pin.ts`** (`npx ts-node scripts/set-pin.ts <nom> <pin>`) | Pas d'endpoint HTTP de changement de PIN (surface d'attaque inutile pour 2 users) ; le script hash avant d'écrire |
| Migration en prod | **Manuelle via Supabase SQL Editor** (pas de `migrate deploy` dans le build) | Le pooler PgBouncer 6543 (transaction mode) est incompatible avec les migrations Prisma → boot hang (voir ADR-004). Les UPDATE Prisma Client passent, seuls les DDL migrateurs bloquent |
| Protection des routes | **Middleware `requireAuth`** + wrapper `asyncHandler` sur toutes les routes | Express 4 ne catch pas les rejets de promises async → crash process sans wrapper (incident du 23/12 : redémarrages en boucle + 502) |
| Écran de connexion | **Fidèle aux maquettes Stitch** : profils côte à côte avec accent par profil (Nathan azure/cyan, Mélanie coral/pink), pavé 3×4, dots colorés, auto-submit au 4ème chiffre, clavier physique 0-9/Backspace/Escape | Validé par Nathan ; deux palettes : clair « Corail & Azur », sombre « Charbon & Néon » |

## Conséquences

- `GET /accounts` est **public** (nécessaire pour afficher les profils avant login) mais ne renvoie que `id` + `name` (jamais de hash).
- `GET /items` et toutes les routes items renvoient **401** sans token valide.
- Le frontend stocke le token en `localStorage` (`mystack-token`), le renvoie en header Bearer, restaure la session via `GET /auth/me` au montage, et redirige automatiquement vers le login sur toute 401.
- Le smoke-test CI utilise les secrets GitHub `SMOKE_ACCOUNT_ID` / `SMOKE_PIN` pour se connecter avant de tester `/items`.
- Le bouton logout (icône 🚪 discret dans l'AppBar) appelle `POST /auth/logout` puis nettoie le localStorage.

## Pièges rencontrés (anti-récurrence)

1. **`prisma migrate deploy` contre le pooler PgBouncer 6543** → boot hang indéfini (connexions transaction-mode incompatibles avec les DDL migrateurs). Solution : migration manuelle en SQL dans Supabase SQL Editor, ou configurer `directUrl` (port 5432) pour les migrations.
2. **Routes async sans wrapper dans Express 4** → un rejet de promise non catché crash le process (redémarrages Railway en boucle + 502). Solution : wrapper `asyncHandler` systématique + middleware d'erreur global.
3. **Le dev server Vite ne recharge pas `tailwind.config.js` à chaud** → CSS périmé après modification des tokens. Solution : redémarrer le dev server après toute modif de `tailwind.config.js`.
4. **`tailwind-merge` ne connaît pas les couleurs custom** (ex: `action`) → le variant `default` de Button shadcn écrasait `bg-action`. Solution : variant `action` dédié dans `button.tsx`.
