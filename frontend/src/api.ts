// ============================================================
// frontend/src/api.ts — Appels à l'API backend
//
// Toutes les requêtes partent vers "/items" (chemin relatif).
// Grâce au proxy Vite (vite.config.ts), elles sont forwardées
// vers http://localhost:3000/items automatiquement.
//
// fetch() est l'API native du navigateur pour faire des requêtes HTTP.
// ============================================================

import type { Item } from "./types";

// GET /items — récupère la liste complète des items
export async function fetchItems(): Promise<Item[]> {
  const res = await fetch("/items");
  if (!res.ok) throw new Error(`Erreur ${res.status} sur GET /items`);
  return res.json();
}

// POST /items — crée un item
export async function createItem(data: { name: string; description?: string }): Promise<Item> {
  const res = await fetch("/items", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(`Erreur ${res.status} sur POST /items`);
  return res.json();
}

// PUT /items/:id — modifie un item existant
export async function updateItem(id: number, data: { name?: string; description?: string }): Promise<Item> {
  const res = await fetch(`/items/${id}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(`Erreur ${res.status} sur PUT /items/${id}`);
  return res.json();
}

// DELETE /items/:id — supprime un item
export async function deleteItem(id: number): Promise<void> {
  const res = await fetch(`/items/${id}`, { method: "DELETE" });
  if (!res.ok && res.status !== 204) throw new Error(`Erreur ${res.status} sur DELETE /items/${id}`);
}
