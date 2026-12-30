// ============================================================
// frontend/src/weekend/components/MealsSection.tsx — Repas & cuisine.
//
// La liste des repas reste visible sous forme de résumés cliquables. Un clic
// ouvre une grande modale d'édition avec un grand Textarea pour la note et la
// gestion additive des inscrits. Les badges des inscrits ont toujours leur
// croix de désaffectation, qui agit immédiatement sur le repas concerné.
// ============================================================

import { useEffect, useState, type FormEvent } from "react";
import { Pencil, Plus, Trash2, Utensils } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

import { createId, DAYS } from "../data";
import { normalizeParticipantName } from "../personColor";
import { addNameToList, removeNameFromList } from "../personList";
import type { DayId, Meal, MealType, WeekendSectionProps } from "../types";
import { getMealTypeLabel, getMealTypeRank, MEAL_TYPES, normalizeMealType } from "../mealType";
import { DaySelect, selectClassName } from "./DaySelect";
import { NameField } from "./NameField";
import { PersonBadge } from "./PersonBadge";

interface MealTypeSelectProps {
  id: string;
  value: MealType;
  onChange: (type: MealType) => void;
}

/** Select partagé par les modales de création et d'édition d'un repas. */
function MealTypeSelect({ id, value, onChange }: MealTypeSelectProps) {
  return (
    <select
      id={id}
      value={value}
      onChange={(event) => onChange(normalizeMealType(event.target.value))}
      className={selectClassName}
    >
      {MEAL_TYPES.map((item) => (
        <option key={item.id} value={item.id}>{item.label}</option>
      ))}
    </select>
  );
}

/** Construit le titre visible d'un repas, sans modifier son nom enregistré. */
function getMealDisplayTitle(meal: Pick<Meal, "title" | "type" | "day">): string {
  // Un nom saisi par un participant reste prioritaire, y compris après rechargement.
  const existingTitle = meal.title?.trim() ?? "";
  const typeLabel = getMealTypeLabel(meal.type);
  // Le titre concatène le type du repas et le nom saisi, si présent.
  if (existingTitle) return `${typeLabel} — ${existingTitle}`;
  return typeLabel;
}

interface MealFormValues {
  day: DayId;
  type: MealType;
  title: string;
  cookToAdd: string;
  item: string;
}

type MealDetailsValues = Pick<Meal, "day" | "type" | "title" | "item">;

interface AddMealDialogProps {
  open: boolean;
  defaultDay: DayId;
  names: string[];
  onClose: () => void;
  onSave: (values: MealFormValues) => void;
}

/** Formulaire pour créer un nouveau repas, avec un premier inscrit optionnel. */
function AddMealDialog({ open, defaultDay, names, onClose, onSave }: AddMealDialogProps) {
  const [day, setDay] = useState<DayId>(defaultDay);
  const [type, setType] = useState<MealType>("autre");
  const [title, setTitle] = useState("");
  const [cookToAdd, setCookToAdd] = useState("");
  const [item, setItem] = useState("");

  useEffect(() => {
    if (!open) return;
    setDay(defaultDay);
    setType("autre");
    setTitle("");
    setCookToAdd("");
    setItem("");
  }, [open, defaultDay]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // Le nom est facultatif : un repas sans titre reste enregistrable.
    onSave({ day, type, title: title.trim(), cookToAdd: cookToAdd.trim(), item: item.trim() });
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      className="z-50 max-h-[90vh] w-[calc(100%-2rem)] max-w-lg overflow-hidden rounded-xl border border-outline-variant bg-surface-lowest p-0 text-on-surface shadow-xl max-sm:inset-0 max-sm:m-0 max-sm:h-full max-sm:max-h-none max-sm:w-full max-sm:max-w-none max-sm:rounded-none max-sm:border-0"
    >
      <form onSubmit={handleSubmit} className="flex h-full min-h-0 flex-col sm:h-auto sm:max-h-[90vh]">
        <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-5 sm:p-6">
        <div>
          <h2 className="text-lg font-semibold">Ajouter un repas</h2>
          <p className="mt-1 text-sm text-on-surface-variant">Le nom ajouté ici sera le premier inscrit, sans remplacer personne.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="meal-day">Journée</Label>
            <DaySelect id="meal-day" value={day} onChange={setDay} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="meal-type">Type de repas</Label>
            <MealTypeSelect id="meal-type" value={type} onChange={setType} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="meal-title">Repas</Label>
            <Input id="meal-title" value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Ex. Plat ou dessert" autoFocus />
          </div>
        </div>
        <NameField value={cookToAdd} onChange={setCookToAdd} names={names} label="Ton nom (cuisinier)" />
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="meal-item">Détail du plat ou du dessert</Label>
          <Input id="meal-item" value={item} onChange={(event) => setItem(event.target.value)} placeholder="Ex. Des pâtes et une salade" />
        </div>
        </div>
        <div className="flex shrink-0 justify-end gap-2 border-t border-outline-variant bg-surface-lowest p-4">
          <Button type="button" variant="outline" onClick={onClose}>Annuler</Button>
          <Button type="submit">Ajouter le repas</Button>
        </div>
      </form>
    </Dialog>
  );
}

interface MealDetailDialogProps {
  open: boolean;
  meal: Meal | null;
  names: string[];
  onClose: () => void;
  onSave: (values: MealDetailsValues) => void;
  onAddCook: (name: string) => void;
  onRemoveCook: (name: string) => void;
  onDelete: () => void;
}

/** Grande modale d'édition d'un repas, avec note longue et inscrits additifs. */
function MealDetailDialog({
  open,
  meal,
  names,
  onClose,
  onSave,
  onAddCook,
  onRemoveCook,
  onDelete,
}: MealDetailDialogProps) {
  const [title, setTitle] = useState("");
  const [day, setDay] = useState<DayId>("friday");
  const [type, setType] = useState<MealType>("autre");
  const [item, setItem] = useState("");
  const [cookToAdd, setCookToAdd] = useState("");
  const [error, setError] = useState("");
  const mealId = meal?.id;
  const cooks = meal?.cooks ?? [];
  // Ce libellé suit les choix du formulaire et sert de titre si le nom est vide.
  const displayTitle = getMealDisplayTitle({ title, day, type });

  useEffect(() => {
    if (!open || !meal) return;
    setTitle(meal.title);
    setDay(meal.day);
    setType(normalizeMealType(meal.type));
    setItem(meal.item);
    setCookToAdd("");
    setError("");
    // On dépend de l'identifiant, pas de l'objet : ajouter/retirer un inscrit
    // ne réinitialise pas une note en cours de rédaction dans la modale.
  }, [open, mealId]);

  function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // Un titre vide est valide : l'affichage utilisera le type et le jour.
    onSave({ day, type, title: title.trim(), item: item.trim() });
    onClose();
  }

  function handleAddCook() {
    if (!cookToAdd.trim()) {
      setError("Indique ton nom.");
      return;
    }
    setError("");
    onAddCook(cookToAdd.trim());
    setCookToAdd("");
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      className="z-50 max-h-[90vh] w-[calc(100%-2rem)] max-w-3xl overflow-hidden rounded-xl border border-outline-variant bg-surface-lowest p-0 text-on-surface shadow-xl max-sm:inset-0 max-sm:m-0 max-sm:h-full max-sm:max-h-none max-sm:w-full max-sm:max-w-none max-sm:rounded-none max-sm:border-0"
    >
      <form onSubmit={handleSave} className="flex h-full min-h-0 flex-col sm:h-auto sm:max-h-[90vh]">
        <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto p-5 sm:p-6">
        <div>
          <h2 className="text-lg font-semibold">{title.trim() ? "Modifier le repas" : displayTitle}</h2>
          <p className="mt-1 text-sm text-on-surface-variant">Les inscriptions sont mises à jour immédiatement. Valide pour enregistrer la note et les informations.</p>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="meal-detail-day">Journée</Label>
            <DaySelect id="meal-detail-day" value={day} onChange={setDay} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="meal-detail-type">Type de repas</Label>
            <MealTypeSelect id="meal-detail-type" value={type} onChange={setType} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="meal-detail-title">Repas</Label>
            <Input id="meal-detail-title" value={title} onChange={(event) => setTitle(event.target.value)} />
          </div>
        </div>

        <div>
          <Label>Cuisiniers / inscrits</Label>
          {cooks.length > 0 ? (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {cooks.map((name) => (
                <PersonBadge
                  key={normalizeParticipantName(name)}
                  name={name}
                  onRemove={() => onRemoveCook(name)}
                  removeLabel={`Retirer ${name} de ce repas`}
                />
              ))}
            </div>
          ) : (
            <p className="mt-2 text-sm text-on-surface-variant">Aucun inscrit pour le moment.</p>
          )}
          <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-end">
            <NameField value={cookToAdd} onChange={setCookToAdd} onCommit={handleAddCook} names={names} className="flex-1" />
            <Button type="button" variant="outline" size="sm" className="shrink-0" onClick={handleAddCook}>
              <Plus aria-hidden="true" /> Ajouter
            </Button>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="meal-detail-item">Détail du plat ou du dessert</Label>
          <Textarea
            id="meal-detail-item"
            value={item}
            onChange={(event) => setItem(event.target.value)}
            placeholder="Ex. Des pâtes, une salade et le dessert…"
            className="min-h-[240px] resize-y bg-surface-lowest"
          />
        </div>

        </div>
        {error && <p className="text-sm text-error" role="alert">{error}</p>}
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-outline-variant bg-surface-lowest p-4">
          <Button type="button" variant="destructive" onClick={onDelete}>
            <Trash2 aria-hidden="true" /> Supprimer
          </Button>
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={onClose}>Fermer</Button>
            <Button type="submit">Valider</Button>
          </div>
        </div>
      </form>
    </Dialog>
  );
}

interface MealCardProps {
  meal: Meal;
  onOpen: () => void;
  onRemoveCook: (name: string) => void;
}

/** Résumé d'un repas avec les noms des inscrits, sans compteur ni note. */
function MealCard({ meal, onOpen, onRemoveCook }: MealCardProps) {
  const displayTitle = getMealDisplayTitle(meal);
  return (
    <div className="cursor-pointer rounded-lg border border-outline-variant bg-background p-3" onClick={onOpen}>
      <button
        type="button"
        onClick={(event) => {
          event.stopPropagation();
          onOpen();
        }}
        aria-label={`Ouvrir ${displayTitle}`}
        className="block w-full rounded-md text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="flex items-start gap-2">
          <Utensils className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
          <span className="min-w-0 flex-1">
            <span className="block font-medium">{displayTitle}</span>
          </span>
          <span className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-primary">
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" /> Modifier
          </span>
        </span>
      </button>
      <div className="mt-2 flex flex-wrap gap-1.5" onClick={(event) => event.stopPropagation()}>
        {meal.cooks.length > 0 ? (
          meal.cooks.map((name) => (
            <PersonBadge
              key={normalizeParticipantName(name)}
              name={name}
              onRemove={() => onRemoveCook(name)}
              removeLabel={`Retirer ${name} de ce repas`}
            />
          ))
        ) : (
          <span className="text-xs text-on-surface-variant">Aucun inscrit</span>
        )}
      </div>
    </div>
  );
}

/** Section Repas & cuisine, avec résumés cliquables et modale d'édition. */
export function MealsSection({ data, setData, names }: WeekendSectionProps) {
  const [addDialogOpen, setAddDialogOpen] = useState(false);
  const [mealDay, setMealDay] = useState<DayId>("friday");
  const [detailMealId, setDetailMealId] = useState<string | null>(null);
  const detailMeal = data.meals.find((meal) => meal.id === detailMealId) ?? null;

  function openAddMeal(day: DayId) {
    setMealDay(day);
    setAddDialogOpen(true);
  }

  function saveNewMeal(values: MealFormValues) {
    setData((previous) => ({
      ...previous,
      meals: [
        ...previous.meals,
        {
          id: createId("meal"),
          day: values.day,
          type: values.type,
          title: values.title,
          item: values.item,
          cooks: addNameToList([], values.cookToAdd),
        },
      ],
    }));
    setAddDialogOpen(false);
  }

  function saveMealDetails(values: MealDetailsValues) {
    if (!detailMealId) return;
    setData((previous) => ({
      ...previous,
      meals: previous.meals.map((meal) =>
        meal.id === detailMealId
          ? { ...meal, ...values }
          : meal,
      ),
    }));
    setDetailMealId(null);
  }

  function addCook(mealId: string, name: string) {
    setData((previous) => ({
      ...previous,
      meals: previous.meals.map((meal) =>
        meal.id === mealId ? { ...meal, cooks: addNameToList(meal.cooks, name) } : meal,
      ),
    }));
  }

  function removeCook(mealId: string, name: string) {
    setData((previous) => ({
      ...previous,
      meals: previous.meals.map((meal) =>
        meal.id === mealId ? { ...meal, cooks: removeNameFromList(meal.cooks, name) } : meal,
      ),
    }));
  }

  function deleteMeal(meal: Meal) {
    if (!window.confirm(`Supprimer le repas « ${getMealDisplayTitle(meal)} » ?`)) return;
    setData((previous) => ({ ...previous, meals: previous.meals.filter((item) => item.id !== meal.id) }));
    setDetailMealId(null);
  }

  return (
    <section id="repas" aria-labelledby="meals-title" className="scroll-mt-24">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex items-center gap-2">
          <Utensils className="h-5 w-5 text-primary" aria-hidden="true" />
          <h2 id="meals-title" className="text-xl font-semibold tracking-tight">Repas &amp; cuisine</h2>
        </div>
        <Button type="button" onClick={() => openAddMeal("friday")}>
          <Plus aria-hidden="true" /> Ajouter un repas
        </Button>
      </div>

      <div className="grid items-start gap-4 lg:grid-cols-3">
        {DAYS.map((day) => {
          const dayMeals = data.meals
            .filter((meal) => meal.day === day.id)
            // `filter` crée un nouveau tableau : ce tri n'altère pas l'état partagé.
            .sort((first, second) => getMealTypeRank(first.type) - getMealTypeRank(second.type));
          return (
            <Card key={day.id} className="border-outline-variant bg-surface-lowest shadow-sm">
              <CardHeader className="flex-row items-center justify-between space-y-0 p-4 pb-3">
                <div>
                  <CardTitle className="text-base">{day.label}</CardTitle>
                  <CardDescription className="mt-1">{dayMeals.length} repas</CardDescription>
                </div>
                <Button type="button" variant="outline" size="sm" onClick={() => openAddMeal(day.id)}>
                  <Plus aria-hidden="true" /> Repas
                </Button>
              </CardHeader>
              <CardContent className="flex flex-col gap-3 p-4 pt-0">
                {dayMeals.map((meal) => (
                  <MealCard
                    key={meal.id}
                    meal={meal}
                    onOpen={() => setDetailMealId(meal.id)}
                    onRemoveCook={(name) => removeCook(meal.id, name)}
                  />
                ))}
                {dayMeals.length === 0 && <p className="text-sm text-on-surface-variant">Aucun repas proposé.</p>}
              </CardContent>
            </Card>
          );
        })}
      </div>

      <AddMealDialog
        open={addDialogOpen}
        defaultDay={mealDay}
        names={names}
        onClose={() => setAddDialogOpen(false)}
        onSave={saveNewMeal}
      />
      <MealDetailDialog
        open={detailMeal !== null}
        meal={detailMeal}
        names={names}
        onClose={() => setDetailMealId(null)}
        onSave={saveMealDetails}
        onAddCook={(name) => {
          if (detailMealId) addCook(detailMealId, name);
        }}
        onRemoveCook={(name) => {
          if (detailMealId) removeCook(detailMealId, name);
        }}
        onDelete={() => {
          if (detailMeal) deleteMeal(detailMeal);
        }}
      />
    </section>
  );
}
