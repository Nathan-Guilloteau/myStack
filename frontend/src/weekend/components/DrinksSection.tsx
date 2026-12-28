// ============================================================
// frontend/src/weekend/components/DrinksSection.tsx — Boissons.
//
// Les boissons sont regroupées en deux listes fines : vendredi et les autres jours.
// Sur web, chaque ligne affiche le nom, les responsables et les actions.
// Sur mobile, une ligne courte ouvre une modale pour gérer la boisson.
// ============================================================

import { useEffect, useState, type FormEvent } from "react";
import { GlassWater, Plus, Trash2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { createId, DRINK_CATEGORIES } from "../data";
import { normalizeParticipantName } from "../personColor";
import { addNameToList, removeNameFromList } from "../personList";
import type { Drink, DrinkCategory, WeekendSectionProps } from "../types";
import { selectClassName } from "./DaySelect";
import { NameField } from "./NameField";
import { PersonBadge } from "./PersonBadge";

interface DrinkFormValues {
  name: string;
  category: DrinkCategory;
  responsibleToAdd: string;
}

/** Informations modifiables d'une boisson dans la modale mobile. */
type DrinkDetailsValues = Pick<Drink, "name" | "category">;

interface DrinkFormDialogProps {
  open: boolean;
  names: string[];
  onClose: () => void;
  onSave: (values: DrinkFormValues) => void;
}

/** Formulaire d'ajout avec choix de la section et responsable optionnel. */
function DrinkFormDialog({ open, names, onClose, onSave }: DrinkFormDialogProps) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState<DrinkCategory>("friday");
  const [responsibleToAdd, setResponsibleToAdd] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setName("");
    setCategory("friday");
    setResponsibleToAdd("");
    setError("");
  }, [open]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!name.trim()) {
      setError("Renseigne le nom de la boisson.");
      return;
    }
    onSave({ name: name.trim(), category, responsibleToAdd: responsibleToAdd.trim() });
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      className="w-[calc(100%-2rem)] max-w-lg rounded-xl border border-outline-variant bg-surface-lowest p-0 text-on-surface shadow-xl"
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-3 p-3 sm:gap-5 sm:p-6">
        <div>
          <h2 className="text-lg font-semibold">Ajouter une boisson</h2>
          <p className="mt-1 text-sm text-on-surface-variant">Choisis la section et, si tu le souhaites, ton nom de responsable.</p>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="drink-name">Boisson à amener</Label>
          <Input id="drink-name" value={name} onChange={(event) => setName(event.target.value)} placeholder="Ex. Eau, jus de fruit…" autoFocus />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="drink-category">Section</Label>
          <select
            id="drink-category"
            value={category}
            onChange={(event) => setCategory(event.target.value as DrinkCategory)}
            className={selectClassName}
          >
            {DRINK_CATEGORIES.map((item) => (
              <option key={item.id} value={item.id}>{item.label}</option>
            ))}
          </select>
        </div>
        <NameField value={responsibleToAdd} onChange={setResponsibleToAdd} names={names} label="Ton nom (responsable)" />
        {error && <p className="text-sm text-error" role="alert">{error}</p>}
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>Annuler</Button>
          <Button type="submit">Ajouter la boisson</Button>
        </div>
      </form>
    </Dialog>
  );
}

interface DrinkRowProps {
  drink: Drink;
  names: string[];
  onOpenMobile: () => void;
  onAddResponsible: (name: string) => void;
  onRemoveResponsible: (name: string) => void;
  onDelete: () => void;
}

/** Deux rendus responsive : ligne mobile courte et ligne web complète. */
function DrinkRow({
  drink,
  names,
  onOpenMobile,
  onAddResponsible,
  onRemoveResponsible,
  onDelete,
}: DrinkRowProps) {
  const [responsibleToAdd, setResponsibleToAdd] = useState("");

  function handleAddResponsible() {
    if (!responsibleToAdd.trim()) return;
    onAddResponsible(responsibleToAdd.trim());
    setResponsibleToAdd("");
  }

  return (
    <div>
      {/* Mobile : nom cliquable + badges responsables compacts, sans input. */}
      <div
        className="flex w-full items-center gap-1 px-0 py-1 text-left text-xs font-medium sm:hidden"
        onClick={onOpenMobile}
      >
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onOpenMobile();
          }}
          className="min-w-0 flex-1 truncate text-left"
          title={`Ouvrir les détails de ${drink.name}`}
          aria-label={`Ouvrir les détails de ${drink.name}`}
        >
          {drink.name}
        </button>
        {drink.responsibles.length > 0 && (
          <div
            className="flex max-w-[65%] min-w-0 flex-wrap items-center justify-end gap-1"
            onClick={(event) => event.stopPropagation()}
          >
            {drink.responsibles.map((name) => (
              <PersonBadge
                key={normalizeParticipantName(name)}
                name={name}
                onRemove={() => onRemoveResponsible(name)}
                removeLabel={`Retirer ${name} de cette boisson`}
                className="max-w-16 shrink-0 gap-0.5 px-1 py-0 text-[10px] [&>button]:p-1"
              />
            ))}
          </div>
        )}
      </div>

      {/* Web : la ligne complète ouvre la modale, sauf depuis ses contrôles. */}
      <div
        className="hidden cursor-pointer items-center gap-1 py-1 sm:flex sm:gap-2 sm:py-2"
        onClick={onOpenMobile}
        title={`Ouvrir les détails de ${drink.name}`}
      >
        <p className="min-w-0 flex-1 truncate text-xs font-medium sm:text-sm" title={drink.name}>{drink.name}</p>
        <div
          className="flex min-w-0 shrink-0 flex-nowrap items-center justify-end gap-1 sm:shrink sm:flex-wrap sm:justify-start sm:gap-1.5"
          onClick={(event) => event.stopPropagation()}
        >
          {drink.responsibles.map((name) => (
            <PersonBadge
              key={normalizeParticipantName(name)}
              name={name}
              onRemove={() => onRemoveResponsible(name)}
              removeLabel={`Retirer ${name} de cette boisson`}
              className="max-w-20 px-1.5 py-0 text-[10px] sm:max-w-full sm:px-2.5 sm:py-0.5 sm:text-xs"
            />
          ))}
          <NameField
            compact
            value={responsibleToAdd}
            onChange={setResponsibleToAdd}
            names={names}
            label="Ton nom (responsable)"
            className="w-20 sm:w-36"
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-7 w-7 sm:h-8 sm:w-8"
            onClick={handleAddResponsible}
            disabled={!responsibleToAdd.trim()}
            aria-label={`Ajouter un responsable à ${drink.name}`}
            title="Ajouter un responsable"
          >
            <Plus aria-hidden="true" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="h-7 w-7 sm:h-8 sm:w-8"
            onClick={onDelete}
            aria-label={`Supprimer ${drink.name}`}
            title="Supprimer la boisson"
          >
            <Trash2 aria-hidden="true" />
          </Button>
        </div>
      </div>
    </div>
  );
}

interface MobileDrinkDialogProps {
  drink: Drink | null;
  names: string[];
  onClose: () => void;
  onSave: (drinkId: string, values: DrinkDetailsValues) => void;
  onAddResponsible: (name: string) => void;
  onRemoveResponsible: (name: string) => void;
  onDelete: () => void;
}

/** Modale de détails des boissons, réutilisée sur mobile et sur web. */
function MobileDrinkDialog({
  drink,
  names,
  onClose,
  onSave,
  onAddResponsible,
  onRemoveResponsible,
  onDelete,
}: MobileDrinkDialogProps) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState<DrinkCategory>("friday");
  const [responsibleToAdd, setResponsibleToAdd] = useState("");
  const [error, setError] = useState("");
  const drinkId = drink?.id;

  useEffect(() => {
    if (!drink) return;
    setName(drink.name);
    setCategory(drink.category);
    setResponsibleToAdd("");
    setError("");
    // Ne dépend pas de l'objet complet : ajouter un responsable ne réinitialise
    // pas le nom ou la catégorie en cours de modification.
  }, [drinkId]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!drink) return;
    if (!name.trim()) {
      setError("Renseigne le nom de la boisson.");
      return;
    }
    onSave(drink.id, { name: name.trim(), category });
    onClose();
  }

  function handleAddResponsible() {
    if (!responsibleToAdd.trim()) return;
    onAddResponsible(responsibleToAdd.trim());
    setResponsibleToAdd("");
    setError("");
  }

  return (
    <Dialog
      open={drink !== null}
      onClose={onClose}
      className="max-h-[90vh] w-[calc(100%-2rem)] max-w-md overflow-hidden rounded-xl border border-outline-variant bg-surface-lowest p-0 text-on-surface shadow-xl"
    >
      <form onSubmit={handleSubmit} className="flex max-h-[90vh] flex-col gap-4 overflow-y-auto p-4">
        <div>
          <h2 className="text-lg font-semibold">Détails de la boisson</h2>
          <p className="mt-1 text-sm text-on-surface-variant">Modifie la boisson ou gère ses responsables.</p>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="mobile-drink-name">Boisson</Label>
          <Input id="mobile-drink-name" value={name} onChange={(event) => setName(event.target.value)} />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="mobile-drink-category">Section</Label>
          <select
            id="mobile-drink-category"
            value={category}
            onChange={(event) => setCategory(event.target.value as DrinkCategory)}
            className={selectClassName}
          >
            {DRINK_CATEGORIES.map((item) => (
              <option key={item.id} value={item.id}>{item.label}</option>
            ))}
          </select>
        </div>

        <div>
          <Label>Responsables</Label>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {drink?.responsibles.map((responsible) => (
              <PersonBadge
                key={normalizeParticipantName(responsible)}
                name={responsible}
                onRemove={() => onRemoveResponsible(responsible)}
                removeLabel={`Retirer ${responsible} de cette boisson`}
              />
            ))}
          </div>
          {drink?.responsibles.length === 0 && (
            <p className="mt-2 text-sm text-on-surface-variant">Aucun responsable pour le moment.</p>
          )}
          <div className="mt-3 flex flex-col gap-2">
            <NameField
              value={responsibleToAdd}
              onChange={setResponsibleToAdd}
              names={names}
              label="Ton nom (responsable)"
            />
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="self-start"
              onClick={handleAddResponsible}
              disabled={!responsibleToAdd.trim()}
            >
              <Plus aria-hidden="true" /> Ajouter un responsable
            </Button>
          </div>
        </div>

        {error && <p className="text-sm text-error" role="alert">{error}</p>}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-outline-variant pt-3">
          <Button type="button" variant="destructive" size="sm" onClick={onDelete}>
            <Trash2 aria-hidden="true" /> Supprimer
          </Button>
          <div className="flex gap-2">
            <Button type="button" variant="outline" size="sm" onClick={onClose}>Fermer</Button>
            <Button type="submit" size="sm">Valider</Button>
          </div>
        </div>
      </form>
    </Dialog>
  );
}

/** Section des boissons, avec une liste fine par moment de consommation. */
export function DrinksSection({ data, setData, names }: WeekendSectionProps) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [mobileDrinkId, setMobileDrinkId] = useState<string | null>(null);
  const mobileDrink = data.drinks.find((drink) => drink.id === mobileDrinkId) ?? null;

  function saveDrink(values: DrinkFormValues) {
    setData((previous) => ({
      ...previous,
      drinks: [
        ...previous.drinks,
        {
          id: createId("drink"),
          name: values.name,
          category: values.category,
          responsibles: addNameToList([], values.responsibleToAdd),
        },
      ],
    }));
    setDialogOpen(false);
  }

  /** Met à jour le nom ou la catégorie depuis la modale de détails. */
  function updateDrink(drinkId: string, values: DrinkDetailsValues) {
    setData((previous) => ({
      ...previous,
      drinks: previous.drinks.map((drink) =>
        drink.id === drinkId ? { ...drink, ...values } : drink,
      ),
    }));
  }

  function addResponsible(drinkId: string, name: string) {
    setData((previous) => ({
      ...previous,
      drinks: previous.drinks.map((drink) =>
        drink.id === drinkId
          ? { ...drink, responsibles: addNameToList(drink.responsibles, name) }
          : drink,
      ),
    }));
  }

  function removeResponsible(drinkId: string, name: string) {
    setData((previous) => ({
      ...previous,
      drinks: previous.drinks.map((drink) =>
        drink.id === drinkId
          ? { ...drink, responsibles: removeNameFromList(drink.responsibles, name) }
          : drink,
      ),
    }));
  }

  function deleteDrink(drink: Drink) {
    if (!window.confirm(`Supprimer « ${drink.name} » de la liste des boissons ?`)) return;
    setData((previous) => ({
      ...previous,
      drinks: previous.drinks.filter((item) => item.id !== drink.id),
    }));
    setMobileDrinkId(null);
  }

  return (
    <section id="boissons" aria-labelledby="drinks-title" className="scroll-mt-24">
      <div className="mb-3 flex flex-col gap-3 sm:mb-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <GlassWater className="h-5 w-5 text-primary" aria-hidden="true" />
            <h2 id="drinks-title" className="text-lg font-semibold tracking-tight sm:text-xl">Boissons</h2>
          </div>
          <p className="mt-0.5 text-xs text-on-surface-variant sm:mt-1 sm:text-sm">Classe les boissons par jour et ajoute un responsable en un clic.</p>
        </div>
        <Button type="button" onClick={() => setDialogOpen(true)}>
          <Plus aria-hidden="true" /> Ajouter une boisson
        </Button>
      </div>

      <div className="flex flex-col gap-3 sm:gap-6">
        {DRINK_CATEGORIES.map((category) => {
          const drinks = data.drinks.filter((drink) => drink.category === category.id);
          return (
            <section key={category.id} aria-labelledby={`drink-category-${category.id}`}>
              <div className="mb-1 flex items-center gap-1.5 sm:mb-2 sm:gap-2">
                <h3 id={`drink-category-${category.id}`} className="text-xs font-semibold sm:text-sm">{category.label}</h3>
                <Badge variant="secondary" className="px-1.5 py-0 text-[10px] sm:px-2.5 sm:py-0.5 sm:text-xs">{drinks.length}</Badge>
              </div>
              <div className="divide-y divide-outline-variant rounded-lg border border-outline-variant bg-surface-lowest px-2 sm:px-3">
                {drinks.map((drink) => (
                  <DrinkRow
                    key={drink.id}
                    drink={drink}
                    names={names}
                    onOpenMobile={() => setMobileDrinkId(drink.id)}
                    onAddResponsible={(name) => addResponsible(drink.id, name)}
                    onRemoveResponsible={(name) => removeResponsible(drink.id, name)}
                    onDelete={() => deleteDrink(drink)}
                  />
                ))}
                {drinks.length === 0 && (
                  <p className="py-2 text-xs text-on-surface-variant sm:py-3 sm:text-sm">Aucune boisson dans cette section.</p>
                )}
              </div>
            </section>
          );
        })}
      </div>

      <DrinkFormDialog
        open={dialogOpen}
        names={names}
        onClose={() => setDialogOpen(false)}
        onSave={saveDrink}
      />
      <MobileDrinkDialog
        drink={mobileDrink}
        names={names}
        onClose={() => setMobileDrinkId(null)}
        onSave={updateDrink}
        onAddResponsible={(name) => { if (mobileDrink) addResponsible(mobileDrink.id, name); }}
        onRemoveResponsible={(name) => { if (mobileDrink) removeResponsible(mobileDrink.id, name); }}
        onDelete={() => { if (mobileDrink) deleteDrink(mobileDrink); }}
      />
    </section>
  );
}
