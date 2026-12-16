# ADR-003 — IHM de myStack calquée sur les maquettes Stitch (MYS-7)

- **Statut** : accepté (16/12/2026)
- **Décideurs** : Nathan (validation visuelle des maquettes), Daisy (UIX), Davy (implémentation)
- **Tickets** : MYS-7 (En revue → validé par Nathan le 16/12)

## Contexte

ADR-001 avait tranché : **Miro = wireframes, Stitch = maquettes haute fidélité**. Les maquettes
haute fidélité ont été générées dans le projet Stitch web « myStack » :
https://stitch.withgoogle.com/projects/8530405126153670929 (13 écrans : light/dark ×
desktop/mobile pour la liste d'items + formulaire, plus états loading/erreur ; design system
« Crisp Slate » dans `DESIGN.md`). Le front (React + Vite + TS + shadcn/ui) devait être aligné
dessus (commit `9a29861`).

## Décisions

1. **Source de vérité des maquettes = le projet Stitch web**, manipulé via l'**endpoint MCP V2**
   (`https://stitch.googleapis.com/mcp/v2`, outils `conversation_send_message`, `canvas_list`,
   `file_list`/`file_get`). Le endpoint V1 (`/mcp`) ne génère que dans les projets `PROJECT_DESIGN`
   et renvoie `Precondition check failed` sur un projet `DESIGN_V2` créé sur le site — piège
   documenté dans `vibe-agents/stitch-setup.md`.
2. **Design tokens Stitch (`DESIGN.md`) mappés en variables CSS** (`frontend/src/index.css`),
   consommés via `tailwind.config.js` (`darkMode: "class"`). Aucune dépendance de thème externe.
3. **Dark mode par défaut** selon `prefers-color-scheme` (script anti-FOUC dans `index.html`),
   toggle manuel persisté dans `localStorage("mystack-theme")`. Indigo light `#2563EB`, indigo
   dark `#818CF8` (éclairci par Stitch pour le contraste WCAG-AA ; contraste mesuré 15.16:1).
4. **Layout responsive** : desktop = app bar + table + modale centrée ; mobile (<768px) = cartes +
   bottom sheet 75vh, touch targets ≥ 44px, empty state avec CTA.
5. **Modale en `<dialog>` natif** (`components/ui/dialog.tsx`) — zéro dépendance ajoutée
   (Radix Dialog volontairement évité).
6. **États d'UI** : loading = skeletons shimmer (`components/ui/skeleton.tsx`) + bouton Add
   spinner désactivé ; erreur = panneau « Impossible de charger les items » + « Réessayer »
   (`role="alert"`, refetch) ; empty state avec CTA.
7. **Catégorie stockée provisoirement dans `description`** (pas de colonne dédiée côté BDD ;
   `frontend/src/categories.ts` documente le mapping + repli par hash pour les anciens items).

## Conséquences

- Le CRUD `/items` est inchangé ; aucune librairie ajoutée ; `npm run build` passe.
- Crédits Stitch consommés : ~14/400 le 16/12 (1 écran = 1 crédit « design », reset 00:00 UTC).
- À faire plus tard : vraie colonne `category` dans Prisma (changer `categoryOf()` + `handleSubmit`),
  fermeture de MYS-7, maquettes des états d'erreur d'écriture (POST/PUT/DELETE).
- Le composant `Maquettes.tsx` (échafaudage A/B/C) est supprimé ; le DSL C4 est mis à jour en
  conséquence.
