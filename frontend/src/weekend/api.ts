// frontend/src/weekend/api.ts — Client public de l'état partagé du week-end.
//
// Les appels reprennent apiUrl() de l'API existante : VITE_API_URL en production,
// chemins relatifs en développement via le proxy Vite. Aucun token n'est envoyé.
// ============================================================

import { apiUrl } from "../api";
import type { WeekendData } from "./types";

export interface WeekendResponse {
  data: WeekendData;
  updated_at: string;
}

/** Erreur levée sur réponse 409 : un autre client a écrit depuis la base connue. */
export class WeekendConflictError extends Error {
  /** État courant côté serveur, s'il a été renvoyé par l'API. */
  readonly current: WeekendResponse | null;

  constructor(current: WeekendResponse | null) {
    super("Conflit de version : l'état a été modifié ailleurs");
    this.name = "WeekendConflictError";
    this.current = current;
  }
}

/** GET /api/weekend — retourne null si la ligne main n'existe pas encore. */
export async function getWeekendState(): Promise<WeekendResponse | null> {
  const response = await fetch(apiUrl("/api/weekend"), {
    headers: { Accept: "application/json" },
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Erreur ${response.status} sur GET /api/weekend`);
  return response.json() as Promise<WeekendResponse>;
}

/**
 * PUT /api/weekend — sauvegarde tout l'état, couleurs comprises.
 * `baseUpdatedAt` active le contrôle de version optimiste côté API : si un autre
 * client a écrit entre-temps, une WeekendConflictError est levée avec l'état courant.
 */
export async function putWeekendState(
  data: WeekendData,
  baseUpdatedAt?: string,
): Promise<WeekendResponse> {
  const response = await fetch(apiUrl("/api/weekend"), {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(baseUpdatedAt ? { data, baseUpdatedAt } : { data }),
  });
  if (response.status === 409 || response.status === 428) {
    const body = (await response.json().catch(() => null)) as {
      current?: WeekendResponse | null;
    } | null;
    throw new WeekendConflictError(body?.current ?? null);
  }
  if (!response.ok) throw new Error(`Erreur ${response.status} sur PUT /api/weekend`);
  return response.json() as Promise<WeekendResponse>;
}
