// ============================================================
// frontend/src/weekend/components/DaySelect.tsx — Choix de la journée.
//
// Petit select partagé par les sections Repas & cuisine et Activités afin
// de garder des libellés et une mise en forme identiques.
// ============================================================

import { DAYS } from "../data";
import type { DayId } from "../types";

/** Classes communes aux selects natifs du week-end. */
export const selectClassName =
  "h-9 w-full rounded-md border border-input bg-surface-lowest px-3 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring";

interface DaySelectProps {
  id: string;
  value: DayId;
  onChange: (day: DayId) => void;
}

/** Select réutilisable pour choisir une des trois journées. */
export function DaySelect({ id, value, onChange }: DaySelectProps) {
  return (
    <select
      id={id}
      value={value}
      onChange={(event) => onChange(event.target.value as DayId)}
      className={selectClassName}
    >
      {DAYS.map((day) => (
        <option key={day.id} value={day.id}>{day.label}</option>
      ))}
    </select>
  );
}
