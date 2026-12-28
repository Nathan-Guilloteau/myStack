// frontend/src/weekend/mealType.ts — Types de repas, libellés et normalisation.
//
// Ce helper est utilisé par le formulaire et par la synchronisation Supabase.
// Il évite de modifier data.ts : les listes initiales de repas restent vides.
// ============================================================

import type { Meal, MealType } from "./types";

export const MEAL_TYPES: Array<{ id: MealType; label: string }> = [
  { id: "petit-dejeuner", label: "Petit-déjeuner" },
  { id: "midi", label: "Midi" },
  { id: "gouter", label: "Goûter" },
  { id: "soir", label: "Soir" },
  { id: "autre", label: "Autre" },
];

/** Vérifie qu'une valeur JSON correspond à un type de repas connu. */
export function isMealType(value: unknown): value is MealType {
  return MEAL_TYPES.some((item) => item.id === value);
}

/** Retourne le libellé lisible, avec repli sur « Autre » pour les anciennes données. */
export function getMealTypeLabel(value: unknown): string {
  return MEAL_TYPES.find((item) => item.id === value)?.label ?? "Autre";
}

/** Normalise un type absent ou invalide en « autre ». */
export function normalizeMealType(value: unknown): MealType {
  return isMealType(value) ? value : "autre";
}

/** Position d'un type dans l'ordre d'affichage, avec repli sur « Autre ». */
export function getMealTypeRank(value: unknown): number {
  const normalizedType = normalizeMealType(value);
  return MEAL_TYPES.findIndex((item) => item.id === normalizedType);
}

/** Ajoute le type « autre » aux repas existants qui en sont dépourvus. */
export function normalizeMeals(meals: Meal[]): Meal[] {
  return meals.map((meal) => ({
    ...meal,
    type: normalizeMealType(meal.type),
  }));
}
