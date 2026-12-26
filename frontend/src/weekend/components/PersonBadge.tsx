// ============================================================
// frontend/src/weekend/components/PersonBadge.tsx — Étiquette d'un participant.
//
// Composant d'affichage uniquement : il ne modifie jamais le champ de saisie.
// La couleur vient de la table séquentielle persistée et reste identique
// partout dans la page. Un bouton de retrait optionnel permet de réutiliser le
// badge pour les affectations sans perdre sa couleur.
// ============================================================

import type { CSSProperties } from "react";

import { cn } from "@/lib/utils";

import { useParticipantColorAssignments } from "../ParticipantColorContext";
import { cleanParticipantName, getParticipantColor } from "../personColor";

interface PersonBadgeProps {
  name: string;
  className?: string;
  onRemove?: () => void;
  removeLabel?: string;
}

/** Affiche un nom avec sa couleur unique ; retourne rien pour un nom vide. */
export function PersonBadge({ name, className, onRemove, removeLabel }: PersonBadgeProps) {
  const assignments = useParticipantColorAssignments();
  const color = getParticipantColor(name, assignments);
  if (!color) return null;

  const displayName = cleanParticipantName(name);
  const generatedColorClasses = color.variables
    ? "border-[var(--participant-border)] bg-[var(--participant-bg)] text-[var(--participant-text)] dark:border-[var(--participant-dark-border)] dark:bg-[var(--participant-dark-bg)] dark:text-[var(--participant-dark-text)]"
    : undefined;
  const style = color.variables ? color.variables as CSSProperties : undefined;

  return (
    <span
      className={cn(
        "inline-flex max-w-full items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold",
        color.classes,
        generatedColorClasses,
        className,
      )}
      style={style}
      title={displayName}
    >
      <span className="truncate">{displayName}</span>
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          className="ml-0.5 shrink-0 rounded-full p-0.5 leading-none hover:bg-black/10 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-current dark:hover:bg-white/10"
          aria-label={removeLabel ?? `Retirer ${displayName}`}
        >
          ×
        </button>
      )}
    </span>
  );
}
