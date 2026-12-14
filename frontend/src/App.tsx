// ============================================================
// frontend/src/App.tsx — Composant principal de l'IHM
//
// Structure selon la maquette A (Miro) :
//   - en-tête "myStack"
//   - formulaire Nouveau item (name + description)
//   - liste des items avec boutons Modifier / Supprimer
//
// Le state "items" contient la liste ; "editing" contient l'item
// en cours de modification (null = mode création).
// ============================================================

import { useEffect, useState } from "react";
import type { Item } from "./types";
import { fetchItems, createItem, updateItem, deleteItem } from "./api";

export default function App() {
  // Liste des items affichée (chargée depuis l'API au démarrage)
  const [items, setItems] = useState<Item[]>([]);
  // Champs du formulaire
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  // Item en cours d'édition (null = on crée un nouvel item)
  const [editing, setEditing] = useState<Item | null>(null);
  // Message d'erreur affiché en haut si besoin
  const [error, setError] = useState<string | null>(null);

  // useEffect avec [] : s'exécute UNE seule fois au chargement du composant
  // → on va chercher les items au démarrage
  useEffect(() => {
    fetchItems()
      .then(setItems)
      .catch((e) => setError(e.message));
  }, []);

  // Remet le formulaire à zéro
  function resetForm() {
    setName("");
    setDescription("");
    setEditing(null);
  }

  // Soumission du formulaire (création OU modification selon "editing")
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault(); // empêche le rechargement de la page
    setError(null);
    try {
      if (editing) {
        // Mode édition : PUT sur l'item existant
        const updated = await updateItem(editing.id, { name, description });
        setItems(items.map((it) => (it.id === updated.id ? updated : it)));
      } else {
        // Mode création : POST
        const created = await createItem({ name, description });
        setItems([created, ...items]); // ajoute en haut de la liste
      }
      resetForm();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  // Passe le formulaire en mode édition avec les valeurs de l'item cliqué
  function startEdit(item: Item) {
    setEditing(item);
    setName(item.name);
    setDescription(item.description ?? "");
  }

  // Suppression avec rechargement de la liste
  async function handleDelete(id: number) {
    setError(null);
    try {
      await deleteItem(id);
      setItems(items.filter((it) => it.id !== id));
    } catch (e) {
      setError((e as Error).message);
    }
  }

  return (
    <div style={{ maxWidth: 720, margin: "2rem auto", fontFamily: "sans-serif" }}>
      {/* En-tête */}
      <h1>myStack — Items</h1>

      {/* Message d'erreur */}
      {error && <p style={{ color: "red" }}>Erreur : {error}</p>}

      {/* Formulaire create / edit */}
      <form onSubmit={handleSubmit} style={{ display: "flex", gap: 8, marginBottom: 16 }}>
        <input
          placeholder="Nom"
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          style={{ flex: 1, padding: 8 }}
        />
        <input
          placeholder="Description"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          style={{ flex: 2, padding: 8 }}
        />
        <button type="submit">{editing ? "💾 Save" : "+ Nouveau"}</button>
        {editing && (
          <button type="button" onClick={resetForm}>
            Annuler
          </button>
        )}
      </form>

      {/* Liste des items */}
      {items.length === 0 ? (
        <p>Aucun item pour le moment.</p>
      ) : (
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ textAlign: "left", borderBottom: "2px solid #ddd" }}>
              <th>ID</th>
              <th>Nom</th>
              <th>Description</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id} style={{ borderBottom: "1px solid #eee" }}>
                <td>{item.id}</td>
                <td>{item.name}</td>
                <td>{item.description}</td>
                <td>
                  <button onClick={() => startEdit(item)}>Modifier</button>{" "}
                  <button onClick={() => handleDelete(item.id)}>Supprimer</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
