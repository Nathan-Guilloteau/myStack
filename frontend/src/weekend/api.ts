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

/** GET /api/weekend — retourne null si la ligne main n'existe pas encore. */
export async function getWeekendState(): Promise<WeekendResponse | null> {
  const response = await fetch(apiUrl("/api/weekend"), {
    headers: { Accept: "application/json" },
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Erreur ${response.status} sur GET /api/weekend`);
  return response.json() as Promise<WeekendResponse>;
}

/** PUT /api/weekend — sauvegarde tout l'état, couleurs comprises. */
export async function putWeekendState(data: WeekendData): Promise<WeekendResponse> {
  const response = await fetch(apiUrl("/api/weekend"), {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ data }),
  });
  if (!response.ok) throw new Error(`Erreur ${response.status} sur PUT /api/weekend`);
  return response.json() as Promise<WeekendResponse>;
}
