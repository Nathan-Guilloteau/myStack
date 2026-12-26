// ============================================================
// frontend/src/weekend/useParticipantColors.ts — Hook des couleurs uniques.
//
// Le hook réconcilie les participants dérivation avec la table persistée,
// puis la sauvegarde dès qu'une nouvelle attribution est nécessaire.
// ============================================================

import { useEffect, useMemo, useState } from "react";

import {
  areParticipantColorMapsEqual,
  loadParticipantColorAssignments,
  reconcileParticipantColors,
  saveParticipantColorAssignments,
  type ParticipantColorMap,
} from "./personColor";

/** Retourne la table effective et la persiste après chaque nouvelle attribution. */
export function useParticipantColors(participants: readonly string[]): ParticipantColorMap {
  const [storedAssignments, setStoredAssignments] = useState<ParticipantColorMap>(
    loadParticipantColorAssignments,
  );

  // Le calcul effectif est fait pendant le rendu : un nouveau badge reçoit
  // immédiatement sa couleur, sans attendre un second rendu React.
  const assignments = useMemo(
    () => reconcileParticipantColors(participants, storedAssignments),
    [participants, storedAssignments],
  );

  useEffect(() => {
    setStoredAssignments((previous) =>
      areParticipantColorMapsEqual(previous, assignments) ? previous : assignments,
    );
    saveParticipantColorAssignments(assignments);
  }, [assignments]);

  return assignments;
}
