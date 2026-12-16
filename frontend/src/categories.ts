// ============================================================
// frontend/src/categories.ts — Catégories d'items + pilules colorées.
//
// Les 5 catégories et leurs paires fond/texte viennent de la
// maquette Stitch (DESIGN.md). Chaque paire est définie une seule
// fois en variables CSS (light + dark dans index.css) : les classes
// Tailwind ci-dessous fonctionnent donc dans les DEUX thèmes.
//
// Persistance : le backend n'a qu'un champ libre `description`
// (on ne touche pas au schéma Prisma dans cette mission) → on y
// stocke le nom de la catégorie choisie dans le formulaire.
// ============================================================

import type { Item } from "./types";

export const CATEGORIES = ["Workspace", "Electronics", "Reading", "Home", "Travel"] as const;

export type Category = (typeof CATEGORIES)[number];

// Classe Tailwind de la pilule pour chaque catégorie (fond + texte)
export const CATEGORY_BADGE_CLASSES: Record<Category, string> = {
  Workspace: "bg-badge-teal text-on-badge-teal",
  Electronics: "bg-badge-purple text-on-badge-purple",
  Reading: "bg-badge-amber text-on-badge-amber",
  Home: "bg-badge-emerald text-on-badge-emerald",
  Travel: "bg-badge-rose text-on-badge-rose",
};

// Est-ce qu'une chaîne est une catégorie connue ?
export function isCategory(value: string | null | undefined): value is Category {
  return !!value && (CATEGORIES as readonly string[]).includes(value);
}

// Catégorie affichée pour un item :
//  - son `description` si c'est une catégorie valide (cas normal,
//    renseigné via le formulaire) ;
//  - sinon repli déterministe basé sur un hash du nom, pour que
//    les anciens items (description libre) aient toujours une
//    pilule stable et cohérente.
export function categoryOf(item: Item): Category {
  if (isCategory(item.description)) return item.description;
  let hash = 0;
  for (let i = 0; i < item.name.length; i++) {
    hash = (hash * 31 + item.name.charCodeAt(i)) >>> 0;
  }
  return CATEGORIES[hash % CATEGORIES.length];
}
