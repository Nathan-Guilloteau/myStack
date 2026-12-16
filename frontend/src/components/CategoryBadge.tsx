// ============================================================
// frontend/src/components/CategoryBadge.tsx — Pilule de catégorie.
//
// Rendu identique à la maquette Stitch : pill arrondie (rounded-full)
// avec fond teinté + texte saturé, contraste WCAG AA dans les deux
// thèmes (les couleurs viennent des variables CSS light/dark).
// ============================================================

import { CATEGORY_BADGE_CLASSES, type Category } from "@/categories";
import { cn } from "@/lib/utils";

export function CategoryBadge({ category, className }: { category: Category; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold",
        CATEGORY_BADGE_CLASSES[category],
        className
      )}
    >
      {category}
    </span>
  );
}
