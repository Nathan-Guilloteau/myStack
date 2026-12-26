// frontend/src/weekend/useParticipantColors.ts — Couleurs uniques contrôlées par l'état partagé.
//
// Le hook ne lit ni n'écrit localStorage : la table reçue via props fait partie
// de WeekendData et sera donc sauvegardée avec le reste de l'état via l'API.
// ============================================================

import { useEffect, useMemo, useRef } from "react";

import {
  areParticipantColorMapsEqual,
  reconcileParticipantColors,
  type ParticipantColorMap,
} from "./personColor";

/**
 * Réconcilie les participants avec les couleurs déjà présentes dans WeekendData.
 * `onChange` remonte uniquement les nouvelles attributions vers le state partagé.
 */
export function useParticipantColors(
  participants: readonly string[],
  storedAssignments: ParticipantColorMap,
  onChange: (assignments: ParticipantColorMap) => void,
): ParticipantColorMap {
  const assignments = useMemo(
    () => reconcileParticipantColors(participants, storedAssignments),
    [participants, storedAssignments],
  );
  const onChangeRef = useRef(onChange);

  // Évite de dépendre de l'identité d'une callback inline à chaque rendu.
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    if (!areParticipantColorMapsEqual(storedAssignments, assignments)) {
      onChangeRef.current(assignments);
    }
  }, [assignments, storedAssignments]);

  return assignments;
}
