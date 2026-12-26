// ============================================================
// frontend/src/weekend/personList.ts — Listes de noms partagées.
//
// Les repas et le matériel utilisent ces helpers pour ajouter des personnes
// sans doublon et retirer uniquement une inscription précise.
// ============================================================

import { normalizeParticipantName } from "./personColor";

/** Ajoute un nom s'il est absent, sans toucher aux autres inscriptions. */
export function addNameToList(names: string[], name: string): string[] {
  const cleanName = name.trim().replace(/\s+/g, " ");
  const normalizedName = normalizeParticipantName(cleanName);
  if (!normalizedName || names.some((person) => normalizeParticipantName(person) === normalizedName)) {
    return names;
  }
  return [...names, cleanName];
}

/** Retire uniquement le nom normalisé demandé dans cette liste. */
export function removeNameFromList(names: string[], name: string): string[] {
  const normalizedName = normalizeParticipantName(name);
  return names.filter((person) => normalizeParticipantName(person) !== normalizedName);
}
