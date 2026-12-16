// ============================================================
// frontend/src/components/ItemsTable.tsx — Vue DESKTOP de la liste :
// un tableau (Nom / Catégorie / Date de création / Actions) dans une
// carte, exactement comme la maquette mystack-items (desktop).
// Ce composant n'est rendu qu'en desktop (classe "hidden md:block"
// posée par le parent) : sur mobile, ce sont les cartes qui prennent
// le relais (voir ItemsCards.tsx).
// ============================================================

import type { Item } from "@/types";
import { categoryOf } from "@/categories";
import { formatDate } from "@/lib/format";

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CategoryBadge } from "@/components/CategoryBadge";
import { ItemActions } from "@/components/ItemActions";

interface ItemsTableProps {
  items: Item[];
  onEdit: (item: Item) => void;
  onDelete: (item: Item) => void;
  children?: React.ReactNode; // état vide affiché sous le tableau
}

export function ItemsTable({ items, onEdit, onDelete, children }: ItemsTableProps) {
  return (
    <div className="w-full overflow-hidden rounded-lg border border-outline-variant bg-surface-lowest shadow-sm">
      <Table>
        <TableHeader>
          {/* En-têtes en petites capitales grises, comme la maquette */}
          <TableRow className="border-b border-outline-variant bg-surface-low hover:bg-surface-low">
            <TableHead className="w-[44%] px-6 py-3.5 text-xs font-semibold uppercase tracking-wider text-on-surface-variant">
              Nom
            </TableHead>
            <TableHead className="w-[22%] px-6 py-3.5 text-xs font-semibold uppercase tracking-wider text-on-surface-variant">
              Catégorie
            </TableHead>
            <TableHead className="w-[20%] px-6 py-3.5 text-xs font-semibold uppercase tracking-wider text-on-surface-variant">
              Date de création
            </TableHead>
            <TableHead className="w-[14%] px-6 py-3.5 text-right text-xs font-semibold uppercase tracking-wider text-on-surface-variant">
              Actions
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody className="divide-y divide-surface-high">
          {items.map((item) => (
            <TableRow key={item.id} className="transition-colors duration-150 ease-out hover:bg-surface-low">
              <TableCell className="px-6 py-4 text-sm font-medium text-on-surface">{item.name}</TableCell>
              <TableCell className="px-6 py-4">
                <CategoryBadge category={categoryOf(item)} />
              </TableCell>
              {/* tabular-nums : chiffres à chasse fixe, alignés verticalement */}
              <TableCell className="px-6 py-4 text-sm tabular-nums text-on-surface-variant">
                {formatDate(item.createdAt)}
              </TableCell>
              <TableCell className="px-6 py-4 text-right">
                <ItemActions itemName={item.name} onEdit={() => onEdit(item)} onDelete={() => onDelete(item)} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {/* L'état vide (recherche sans résultat) est rendu ici par le parent */}
      {children}
    </div>
  );
}
