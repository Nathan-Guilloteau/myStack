// ============================================================
// frontend/src/weekend/ParticipantColorContext.tsx — Contexte des couleurs.
//
// Le provider distribue la table persistée à tous les PersonBadge sans avoir
// à passer les couleurs comme props dans chaque section de l'application.
// ============================================================

import { createContext, useContext, type ReactNode } from "react";

import type { ParticipantColorMap } from "./personColor";

const ParticipantColorContext = createContext<ParticipantColorMap>({});

interface ParticipantColorProviderProps {
  assignments: ParticipantColorMap;
  children: ReactNode;
}

/** Fournit la table de couleurs unique à toute la page du week-end. */
export function ParticipantColorProvider({ assignments, children }: ParticipantColorProviderProps) {
  return (
    <ParticipantColorContext.Provider value={assignments}>
      {children}
    </ParticipantColorContext.Provider>
  );
}

/** Lit la table courante ; les badges se recalculent quand elle change. */
export function useParticipantColorAssignments(): ParticipantColorMap {
  return useContext(ParticipantColorContext);
}
