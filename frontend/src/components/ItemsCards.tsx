// ============================================================
// frontend/src/components/ItemsCards.tsx — Vue MOBILE de la liste :
// des CARTES (pas de tableau) comme la maquette mystack-items-mobile.
// Rendu uniquement en mobile ("md:hidden" posé par le parent).
//
// Chaque carte : nom de l'item, pilule de catégorie + date, et les
// boutons d'action 44x44px à droite.
// ============================================================

import type { Item } from "@/types";
import { categoryOf } from "@/categories";
import { formatDate } from "@/lib/format";

import { CategoryBadge } from "@/components/CategoryBadge";
import { ItemActions } from "@/components/ItemActions";

interface ItemsCardsProps {
  items: Item[];
  onEdit: (item: Item) => void;
  onDelete: (item: Item) => void;
}

export function ItemsCards({ items, onEdit, onDelete }: ItemsCardsProps) {
  return (
    <ul className="flex flex-col gap-2" aria-label="Liste des items">
      {items.map((item) => (
        <li
          key={item.id}
          className="flex flex-col gap-3 rounded-lg border border-outline-variant bg-surface-lowest p-4 shadow-sm"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex min-w-0 flex-col gap-2">
              {/* min-w-0 + text-balance : le nom long passe à la ligne proprement */}
              <h2 className="text-sm font-medium leading-6 text-on-surface text-balance">{item.name}</h2>
              <div className="flex flex-wrap items-center gap-2">
                <CategoryBadge category={categoryOf(item)} />
                <span className="text-sm tabular-nums text-on-surface-variant">{formatDate(item.createdAt)}</span>
              </div>
            </div>
            <ItemActions
              mobile
              itemName={item.name}
              onEdit={() => onEdit(item)}
              onDelete={() => onDelete(item)}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
