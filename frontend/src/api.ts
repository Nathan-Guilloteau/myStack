// ============================================================
// frontend/src/api.ts — Appels à l'API backend (avec auth).
//
// En DEV (local) : VITE_API_URL est vide → chemins relatifs,
//   le proxy Vite forward vers http://localhost:3000.
// En PROD (Vercel) : VITE_API_URL = URL de l'API déployée.
//
// Auth : le token de session est stocké en localStorage
// ("mystack-token") et envoyé en "Authorization: Bearer <token>"
// sur chaque appel. Les routes /items exigent ce token (401 sinon).
// Le PIN n'est jamais stocké côté client : il est envoyé au
// login puis oublié.
// ============================================================

import type { Item } from "./types";

const API_URL = import.meta.env.VITE_API_URL || "";

const TOKEN_KEY = "mystack-token";

// ------------------------------------------------------------
// Token de session (localStorage)
// ------------------------------------------------------------

export function getToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setToken(token: string | null): void {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // localStorage indisponible : session valable pour l'onglet seulement
  }
}

/** Callback appelé quand l'API répond 401 (session expirée/invalide). */
let onUnauthorized: (() => void) | null = null;
export function setOnUnauthorized(cb: (() => void) | null): void {
  onUnauthorized = cb;
}

function authHeaders(): Record<string, string> {
  const token = getToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
}

/** Construit une URL avec la même configuration que les routes API existantes. */
export function apiUrl(path: string): string {
  return `${API_URL}${path}`;
}

/** Fetch avec header Authorization + gestion centralisée du 401. */
async function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const res = await fetch(apiUrl(path), {
    ...init,
    headers: { ...authHeaders(), ...(init.headers || {}) },
  });
  if (res.status === 401 && onUnauthorized) onUnauthorized();
  return res;
}

// ------------------------------------------------------------
// Types auth
// ------------------------------------------------------------

export interface Account {
  id: number;
  name: string;
}

export interface SessionUser {
  id: number;
  name: string;
}

// ------------------------------------------------------------
// Auth : comptes, login, logout, session courante
// ------------------------------------------------------------

/** GET /accounts — profils sélectionnables sur l'écran de connexion. */
export async function fetchAccounts(): Promise<Account[]> {
  const res = await apiFetch("/accounts");
  if (!res.ok) throw new Error(`Erreur ${res.status} sur GET /accounts`);
  return res.json();
}

/**
 * POST /auth/login — vérifie le PIN et ouvre une session.
 * @returns le token + l'utilisateur, ou null si le code est incorrect.
 */
export async function login(accountId: number, pin: string): Promise<{ token: string; user: SessionUser } | null> {
  const res = await fetch(apiUrl("/auth/login"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ accountId, pin }),
  });
  if (res.status === 401) return null; // code incorrect
  if (!res.ok) throw new Error(`Erreur ${res.status} sur POST /auth/login`);
  const data = await res.json();
  setToken(data.token);
  return data;
}

/** POST /auth/logout — ferme la session (côté API + local). */
export async function logout(): Promise<void> {
  try {
    await apiFetch("/auth/logout", { method: "POST" });
  } finally {
    setToken(null);
  }
}

/** GET /auth/me — utilisateur de la session courante (null si invalide). */
export async function me(): Promise<SessionUser | null> {
  if (!getToken()) return null;
  const res = await apiFetch("/auth/me");
  if (res.status === 401) return null;
  if (!res.ok) throw new Error(`Erreur ${res.status} sur GET /auth/me`);
  const data = await res.json();
  return data.user;
}

// ------------------------------------------------------------
// Analytics minimal (MYS-16) : compte les visites du site.
// ------------------------------------------------------------

export function trackPageView(): void {
  navigator.sendBeacon("/p/v");
}

// ------------------------------------------------------------
// CRUD /items (routes protégées par requireAuth côté API)
// ------------------------------------------------------------

export async function fetchItems(): Promise<Item[]> {
  const res = await apiFetch("/items");
  if (!res.ok) throw new Error(`Erreur ${res.status} sur GET /items`);
  return res.json();
}

export async function createItem(data: { name: string; description?: string }): Promise<Item> {
  const res = await apiFetch("/items", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(`Erreur ${res.status} sur POST /items`);
  return res.json();
}

export async function updateItem(id: number, data: { name?: string; description?: string }): Promise<Item> {
  const res = await apiFetch(`/items/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(`Erreur ${res.status} sur PUT /items/${id}`);
  return res.json();
}

export async function deleteItem(id: number): Promise<void> {
  const res = await apiFetch(`/items/${id}`, { method: "DELETE" });
  if (!res.ok && res.status !== 204) throw new Error(`Erreur ${res.status} sur DELETE /items/${id}`);
}
