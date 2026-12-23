# 🗂️ Structure du code — myStack

> Généré automatiquement — ne pas éditer à la main. Le rôle de chaque fichier est lu dans son 1er commentaire.

## API (backend, racine du repo)

- `src\auth.ts` — Authentification : hash PIN scrypt+salt, sessions BDD (token 32 octets, expiration 7j), requireAuth, ensureSeedUsers, asyncHandler
- `src\index.ts` — src/index.ts
- `src\metrics.ts` — src/metrics.ts
- `src\routes/`
  - `src\routes\auth.ts` — Routes auth : GET /accounts, POST /auth/login, POST /auth/logout, GET /auth/me
  - `src\routes\items.ts` — src/routes/items.ts (protégées par requireAuth)
- `src\services/`
  - `src\services\itemService.ts` — src/services/itemService.ts
- `src\swagger.ts` — src/swagger.ts

## Scripts

- `scripts\set-pin.ts` — Change le PIN d'un utilisateur en BDD (hash scrypt) : `npx ts-node scripts/set-pin.ts <nom> <pin>`

## Front (frontend/)

- `src\App.tsx` — frontend/src/App.tsx
- `src\api.ts` — frontend/src/api.ts
- `src\categories.ts` — frontend/src/categories.ts
- `src\components/`
  - `src\components\AppBar.tsx` — frontend/src/components/AppBar.tsx
  - `src\components\CategoryBadge.tsx` — frontend/src/components/CategoryBadge.tsx
  - `src\components\ItemActions.tsx` — frontend/src/components/ItemActions.tsx
  - `src\components\ItemDialog.tsx` — frontend/src/components/ItemDialog.tsx
  - `src\components\ItemsCards.tsx` — frontend/src/components/ItemsCards.tsx
  - `src\components\LoginPage.tsx` — Écran de connexion fidèle aux maquettes Stitch : profils Nathan/Mélanie, pavé PIN 3×4, dots colorés, auto-submit, clavier physique, thème clair/sombre
  - `src\components\ItemsTable.tsx` — frontend/src/components/ItemsTable.tsx
  - `src\components\SearchBar.tsx` — frontend/src/components/SearchBar.tsx
  - `src\components\States.tsx` — frontend/src/components/States.tsx
  - `src\components\ui/`
    - `src\components\ui\alert.tsx`
    - `src\components\ui\badge.tsx`
    - `src\components\ui\button.tsx`
    - `src\components\ui\card.tsx`
    - `src\components\ui\dialog.tsx` — frontend/src/components/ui/dialog.tsx
    - `src\components\ui\input.tsx`
    - `src\components\ui\label.tsx`
    - `src\components\ui\skeleton.tsx` — frontend/src/components/ui/skeleton.tsx
    - `src\components\ui\table.tsx`
    - `src\components\ui\textarea.tsx`
- `src\lib/`
  - `src\lib\format.ts` — frontend/src/lib/format.ts
  - `src\lib\theme.ts` — frontend/src/lib/theme.ts
  - `src\lib\utils.ts`
- `src\main.tsx` — frontend/src/main.tsx
- `src\types.ts` — frontend/src/types.ts
- `src\vite-env.d.ts`
