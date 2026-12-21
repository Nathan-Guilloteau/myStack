// ============================================================
// frontend/src/api.ts — Appels à l'API backend
//
// En DEV (local) : VITE_API_URL est vide → on appelle "/items"
//   → le proxy Vite forward vers http://localhost:3000
// En PROD (Vercel) : VITE_API_URL = URL de l'API déployée
//   → on appelle directement cette URL (ex: https://mystack-api.railway.app)
// ============================================================

import type { Item } from "./types";

// URL de l'API : variable d'env VITE_API_URL (définie sur Vercel),
// ou chemin relatif en local (proxy Vite)
const API_URL = import.meta.env.VITE_API_URL || "";

// Construit l'URL complète d'un endpoint /items
// En local : API_URL="" → "/items" (proxy Vite)
// En prod : API_URL="https://..." → "https://.../items"
function apiUrl(path: string): string {
  return `${API_URL}${path}`;
}

// ============================================================
// Analytics minimal (MYS-16) : compte les visites du site.
// Appelé une fois au chargement de l'app (voir App.tsx).
// sendBeacon = POST "fire and forget" : n'attend pas la réponse,
// ne bloque pas la navigation, fonctionne même si l'onglet se ferme.
// ============================================================
export function trackPageView(): void {
  // Beacon en SAME-ORIGIN (chemin relatif) : un rewrite Vercel (vercel.json)
  // forward /p/v vers l'API Railway en prod, et le proxy Vite en dev.
  // → jamais bloqué par les bloqueurs (pas de requête cross-origin, pas "analytics").
  navigator.sendBeacon("/p/v");
}

// GET /items — récupère la liste complète des items
export async function fetchItems(): Promise<Item[]> {
  const res = await fetch(apiUrl("/items"));
  if (!res.ok) throw new Error(`Erreur ${res.status} sur GET /items`);
  return res.json();
}

// POST /items — crée un item
export async function createItem(data: { name: string; description?: string }): Promise<Item> {
  const res = await fetch(apiUrl("/items"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(`Erreur ${res.status} sur POST /items`);
  return res.json();
}

// PUT /items/:id — modifie un item existant
export async function updateItem(id: number, data: { name?: string; description?: string }): Promise<Item> {
  const res = await fetch(apiUrl(`/items/${id}`), {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(`Erreur ${res.status} sur PUT /items/${id}`);
  return res.json();
}

// DELETE /items/:id — supprime un item
export async function deleteItem(id: number): Promise<void> {
  const res = await fetch(apiUrl(`/items/${id}`), { method: "DELETE" });
  if (!res.ok && res.status !== 204) throw new Error(`Erreur ${res.status} sur DELETE /items/${id}`);
}
