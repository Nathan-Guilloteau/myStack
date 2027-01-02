// ============================================================
// frontend/src/etang/api.ts — Client de l'API /api/etang (partie persistante, sans compte).
//
// Comme weekend/api.ts : apiUrl() (chemins relatifs en dev via le proxy Vite,
// VITE_API_URL en prod). Aucun token de session : les joueurs passent leur
// playerId en query, l'admin son token en header X-Etang-Admin.
// ============================================================

import { apiUrl } from "../api";

import type {
  CreateGameResponse,
  EtangConfig,
  EtangState,
  JoinResponse,
} from "./types";

async function request<T>(path: string, init?: RequestInit, adminToken?: string | null): Promise<T> {
  const headers: Record<string, string> = { Accept: "application/json", ...(init?.headers as Record<string, string> | undefined) };
  if (adminToken) headers["X-Etang-Admin"] = adminToken;
  const response = await fetch(apiUrl(path), { cache: "no-store", ...init, headers });
  if (!response.ok) {
    let message = `Erreur ${response.status}`;
    try {
      const body = await response.json();
      if (body?.error) message = body.error;
    } catch {
      // garde le message par défaut
    }
    throw new Error(message);
  }
  return response.json() as Promise<T>;
}

/** GET /api/etang/state — état public + vue privée du joueur + flag admin. */
export function fetchState(playerId?: string | null, adminToken?: string | null): Promise<EtangState> {
  const qs = playerId ? `?playerId=${encodeURIComponent(playerId)}` : "";
  return request<EtangState>(`/api/etang/state${qs}`, undefined, adminToken);
}

/** POST /api/etang/game — crée (ou réinitialise) la partie. Retourne le token admin + le playerId admin. */
export function createGame(
  name: string,
  gameName: string,
  config: Partial<EtangConfig>,
  adminToken?: string | null
): Promise<CreateGameResponse> {
  return request<CreateGameResponse>(
    "/api/etang/game",
    { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name, gameName, config }) },
    adminToken
  );
}

/** POST /api/etang/join — rejoint la partie (ou reconnexion par playerId). */
export function joinGame(name: string, playerId?: string | null): Promise<JoinResponse> {
  return request<JoinResponse>("/api/etang/join", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, playerId: playerId ?? undefined }),
  });
}

/** POST /api/etang/launch — admin : lance la partie (tire les rôles, ouvre le round 1). */
export function launchGame(adminToken: string, startTime?: string, endTime?: string): Promise<EtangState> {
  return request<EtangState>(
    "/api/etang/launch",
    { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ startTime, endTime }) },
    adminToken
  );
}

/** POST /api/etang/rounds — admin : ajoute un round planifié. */
export function addRound(adminToken: string, startTime: string, endTime: string): Promise<EtangState> {
  return request<EtangState>(
    "/api/etang/rounds",
    { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ startTime, endTime }) },
    adminToken
  );
}

/** POST /api/etang/rounds/:index/open — admin : ouvre un round. */
export function openRound(adminToken: string, index: number): Promise<EtangState> {
  return request<EtangState>(`/api/etang/rounds/${index}/open`, { method: "POST" }, adminToken);
}

/** POST /api/etang/rounds/:index/close — admin : clôture un round (résultat calculé). */
export function closeRound(adminToken: string, index: number): Promise<EtangState> {
  return request<EtangState>(`/api/etang/rounds/${index}/close`, { method: "POST" }, adminToken);
}

/** DELETE /api/etang/rounds/:index — admin : supprime un round planifié. */
export function deleteRound(adminToken: string, index: number): Promise<EtangState> {
  return request<EtangState>(`/api/etang/rounds/${index}`, { method: "DELETE" }, adminToken);
}

/** PATCH /api/etang/rounds/:index — admin : modifie les horaires d'un round ouvert ou planifié. */
export function updateRound(adminToken: string, index: number, startTime: string, endTime: string): Promise<EtangState> {
  return request<EtangState>(
    `/api/etang/rounds/${index}`,
    { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ startTime, endTime }) },
    adminToken
  );
}

/** PATCH /api/etang/game — admin : modifie une règle de la partie (ex. { kissesAllowed }). */
export function updateGame(adminToken: string, patch: { kissesAllowed?: boolean }): Promise<EtangState> {
  return request<EtangState>(
    "/api/etang/game",
    { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(patch) },
    adminToken
  );
}

/** POST /api/etang/vote — enregistre le vote du round courant. */
export function submitVote(
  playerId: string,
  assemblyTargetId: string,
  kissTargetId: string | null
): Promise<EtangState> {
  return request<EtangState>("/api/etang/vote", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ playerId, assemblyTargetId, kissTargetId }),
  });
}

/** POST /api/etang/end — admin : termine la partie. */
export function endGame(adminToken: string): Promise<EtangState> {
  return request<EtangState>("/api/etang/end", { method: "POST" }, adminToken);
}
