// ============================================================
// frontend/src/components/ItemDialog.tsx — Formulaire d'ajout /
// modification d'un item, dans une modale native <dialog>.
//
// Une SEULE modale, deux allures (comme les maquettes Stitch) :
//  - desktop : boîte centrée max-w-md, coins arrondis, ombre forte ;
//  - mobile  : bottom sheet plein écran ancré en bas (rounded-t-xl,
//              min-h-[75vh], avec la poignée de drag en haut).
// La bascule est 100% CSS (classes md:*), donc aucun test JS du
// viewport.
//
// Champs : Nom (obligatoire) + Catégorie (liste déroulante des 5
// catégories de la maquette). La catégorie est persistée dans le
// champ `description` de l'API (voir src/categories.ts).
// ============================================================

import * as React from "react";

import { X } from "lucide-react";

import type { Item } from "@/types";
import { CATEGORIES, categoryOf, type Category } from "@/categories";

import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface ItemDialogProps {
  open: boolean;
  // Item en cours d'édition, ou null pour un ajout
  editing: Item | null;
  saving?: boolean;
  onClose: () => void;
  onSubmit: (data: { name: string; category: Category }) => void;
}

export function ItemDialog({ open, editing, saving, onClose, onSubmit }: ItemDialogProps) {
  // Champs du formulaire, réinitialisés à chaque ouverture
  const [name, setName] = React.useState("");
  const [category, setCategory] = React.useState<Category>(CATEGORIES[0]);

  // À chaque ouverture de la modale : on pré-remplit le formulaire
  // (vide pour un ajout, valeurs de l'item pour une édition)
  React.useEffect(() => {
    if (open) {
      setName(editing?.name ?? "");
      setCategory(editing ? categoryOf(editing) : CATEGORIES[0]);
    }
  }, [open, editing]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return; // le champ est required, double sécurité
    onSubmit({ name: trimmed, category });
  }

  const title = editing ? "Modifier l'item" : "Ajouter un item";

  return (
    <Dialog
      open={open}
      onClose={onClose}
      aria-labelledby="item-dialog-title"
      aria-describedby="item-dialog-desc"
      className={
        // Desktop : modale centrée ; Mobile : bottom sheet plein écran en bas
        "m-auto w-full max-w-md rounded-lg border border-outline-variant bg-surface-lowest p-0 shadow-2xl " +
        "max-md:m-0 max-md:max-w-none max-md:inset-x-0 max-md:bottom-0 max-md:top-auto max-md:min-h-[75vh] max-md:rounded-b-none max-md:rounded-t-xl"
      }
    >
      <form onSubmit={handleSubmit} className="flex min-h-[75vh] flex-col justify-between md:min-h-0">
        <div>
          {/* Poignée de drag du bottom sheet (mobile uniquement, déco) */}
          <div className="flex justify-center pb-1 pt-3 md:hidden" aria-hidden="true">
            <div className="h-1 w-10 rounded-full bg-outline-variant" />
          </div>

          {/* En-tête : titre + description + bouton fermer */}
          <header className="flex items-start justify-between gap-4 border-b border-surface-high px-4 py-4 md:px-6 md:py-5">
            <div className="flex flex-col gap-1">
              <h2 id="item-dialog-title" className="text-lg font-semibold text-on-surface">
                {title}
              </h2>
              <p id="item-dialog-desc" className="text-sm text-on-surface-variant">
                Saisissez le nom de l'item et choisissez une catégorie.
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer la boîte de dialogue"
              className="inline-flex h-11 w-11 -mr-2 -mt-1 items-center justify-center rounded text-on-surface-variant transition-colors hover:bg-surface-container hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary md:h-8 md:w-8"
            >
              <X className="h-5 w-5 md:h-5 md:w-5" aria-hidden="true" />
            </button>
          </header>

          {/* Corps du formulaire */}
          <div className="flex flex-col gap-4 px-4 py-5 md:px-6">
            <div className="flex flex-col gap-1">
              <Label htmlFor="item-name">Nom</Label>
              <Input
                id="item-name"
                type="text"
                required
                autoFocus
                placeholder="ex. Clavier mécanique Keychron Q1 Pro"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="min-h-[44px] rounded border-outline-variant bg-surface-lowest px-3 py-2 focus:border-primary focus-visible:ring-2 focus-visible:ring-primary/20 md:min-h-0"
              />
            </div>
            <div className="flex flex-col gap-1">
              <Label htmlFor="item-category">Catégorie</Label>
              {/* <select> natif stylé comme la maquette (pas de librairie) */}
              <select
                id="item-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as Category)}
                className="min-h-[44px] w-full rounded border border-outline-variant bg-surface-lowest px-3 py-2 text-sm text-on-surface transition-colors focus:border-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 md:min-h-0"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Pied : Annuler + Enregistrer. Empilé en mobile, côte à côte en desktop */}
        <footer className="flex flex-col gap-2 border-t border-surface-high bg-surface-low px-4 py-4 md:flex-row md:items-center md:justify-end md:px-6">
          <Button
            type="submit"
            disabled={saving || !name.trim()}
            className="order-1 min-h-[44px] w-full bg-primary text-on-primary shadow-sm hover:bg-on-primary-container hover:text-on-primary-container focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 active:scale-[0.98] md:order-2 md:w-auto md:min-h-0"
          >
            {saving ? "Enregistrement..." : "Enregistrer"}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="order-2 min-h-[44px] w-full border-outline-variant bg-surface-lowest text-on-surface hover:bg-surface-container focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 md:order-1 md:w-auto md:min-h-0"
          >
            Annuler
          </Button>
        </footer>
      </form>
    </Dialog>
  );
}
