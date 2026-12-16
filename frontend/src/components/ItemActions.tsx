// ============================================================
// frontend/src/components/ItemActions.tsx — Boutons d'action
// (modifier / supprimer) d'un item, en icônes seules comme dans
// la maquette Stitch.
//
// - chaque bouton a un aria-label explicite ("Modifier <nom>") ;
// - en mobile (prop mobile=true) les cibles tactiles font 44x44px
//   (w-11 h-11), en desktop 32x32px (w-8 h-8), conformément à la
//   maquette et à la contrainte des 44px minimum.
// ============================================================

import { Pencil, Trash2 } from "lucide-react";

import { cn } from "@/lib/utils";

interface ItemActionsProps {
  itemName: string;
  onEdit: () => void;
  onDelete: () => void;
  mobile?: boolean;
}

export function ItemActions({ itemName, onEdit, onDelete, mobile }: ItemActionsProps) {
  const size = mobile ? "h-11 w-11 [&_svg]:h-5 [&_svg]:w-5" : "h-8 w-8 [&_svg]:h-[18px] [&_svg]:w-[18px]";
  return (
    <div className={cn("inline-flex items-center justify-end gap-1", mobile && "-mr-1.5 -mt-1 shrink-0")}>
      <button
        type="button"
        onClick={onEdit}
        aria-label={`Modifier ${itemName}`}
        className={cn(
          "inline-flex items-center justify-center rounded text-on-surface-variant transition-colors duration-150 ease-out hover:bg-surface-container hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1",
          size
        )}
      >
        <Pencil aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={onDelete}
        aria-label={`Supprimer ${itemName}`}
        className={cn(
          "inline-flex items-center justify-center rounded text-on-surface-variant transition-colors duration-150 ease-out hover:bg-error-container hover:text-error focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-error focus-visible:ring-offset-1",
          size
        )}
      >
        <Trash2 aria-hidden="true" />
      </button>
    </div>
  );
}
