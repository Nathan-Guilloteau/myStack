// ============================================================
// frontend/src/App.tsx — Composant racine de myStack.
//
// IHM alignée sur les maquettes Stitch du projet 8530405126153670929 :
//  - app bar sticky (logo, recherche centrée desktop, thème, "+ Ajouter")
//  - desktop : tableau dans une carte ; mobile : cartes + recherche
//    pleine largeur + bottom sheet plein écran pour le formulaire
//  - thèmes clair/sombre (classe .dark, prefers-color-scheme par
//    défaut, toggle persisté en localStorage)
//  - états chargement (skeletons shimmer) et erreur (panneau +
//    bouton Réessayer)
//
// Le CRUD /items (src/api.ts) est inchangé : on garde exactement les
// mêmes appels fetchItems / createItem / updateItem / deleteItem.
// ============================================================

import { useCallback, useEffect, useMemo, useState } from "react";

import type { Item } from "./types";
import { categoryOf, type Category } from "./categories";
import {
  createItem,
  deleteItem,
  fetchAccounts,
  fetchItems,
  login,
  logout,
  me,
  setOnUnauthorized,
  trackPageView,
  updateItem,
  type SessionUser,
} from "./api";

import { AppBar } from "@/components/AppBar";

import { LoginPage, type LoginAccount } from "@/components/LoginPage";
import { SearchBar } from "@/components/SearchBar";
import { ItemsTable } from "@/components/ItemsTable";
import { ItemsCards } from "@/components/ItemsCards";
import { ItemDialog } from "@/components/ItemDialog";
import { EmptyState, ErrorState, LoadingState } from "@/components/States";
import { Skeleton } from "@/components/ui/skeleton";

// Les trois états possibles de la liste
type Status = "loading" | "error" | "ready";

export default function App() {
  // --- Auth réelle : session persistante + vrais utilisateurs (API) ---
  // "checking" : on vérifie le token stocké au montage (GET /auth/me)
  // "anonymous" : écran de connexion | "authenticated" : app
  const [authStatus, setAuthStatus] = useState<"checking" | "anonymous" | "authenticated">("checking");
  const [user, setUser] = useState<SessionUser | null>(null);
  const [accounts, setAccounts] = useState<LoginAccount[]>([]);

  // Charge les profils depuis l'API et les mappe vers les LoginAccount
  // (accent visuel : Nathan = azure/cyan, Mélanie = coral/pink, alternance au-delà).
  useEffect(() => {
    fetchAccounts()
      .then((list) =>
        setAccounts(
          list.map((a, i) => ({
            id: String(a.id),
            accountId: a.id,
            name: a.name,
            accent: i % 2 === 0 ? "nathan" : "melanie",
          }))
        )
      )
      .catch(() => setAccounts([]));
  }, []);

  // Au montage : si un token est stocké, on valide la session (persistance).
  useEffect(() => {
    me()
      .then((u) => {
        if (u) {
          setUser(u);
          setAuthStatus("authenticated");
        } else {
          setAuthStatus("anonymous");
        }
      })
      .catch(() => setAuthStatus("anonymous"));
  }, []);

  // Si l'API répond 401 (session expirée) → retour à l'écran de connexion.
  useEffect(() => {
    setOnUnauthorized(() => {
      setUser(null);
      setAuthStatus("anonymous");
    });
    return () => setOnUnauthorized(null);
  }, []);

  // Tentative de connexion réelle : appelle POST /auth/login.
  // Résout true si le PIN est accepté, false sinon (→ erreur dans LoginPage).
  async function handleLogin(account: LoginAccount, pin: string): Promise<boolean> {
    try {
      const res = await login(account.accountId, pin);
      if (!res) return false;
      setUser(res.user);
      setAuthStatus("authenticated");
      return true;
    } catch {
      return false;
    }
  }

  // Déconnexion réelle : supprime la session côté API + token local.
  async function handleLogout() {
    await logout();
    setUser(null);
    setAuthStatus("anonymous");
  }

  // --- État des données ---
  const [items, setItems] = useState<Item[]>([]);
  const [status, setStatus] = useState<Status>("loading");
  const [reloadBusy, setReloadBusy] = useState(false);

  // --- État de l'interface ---
  const [query, setQuery] = useState(""); // recherche
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editing, setEditing] = useState<Item | null>(null);
  const [saving, setSaving] = useState(false);

  // Charge (ou recharge) la liste depuis l'API. factorisé dans un
  // useCallback pour pouvoir le passer au bouton "Réessayer".
  const load = useCallback(async (isReload = false) => {
    if (isReload) setReloadBusy(true);
    setStatus("loading");
    try {
      const data = await fetchItems();
      // Tri "du plus récent au plus ancien" (maquette mobile : "Sorted by newest")
      data.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      setItems(data);
      setStatus("ready");
    } catch {
      setStatus("error");
    } finally {
      setReloadBusy(false);
    }
  }, []);

  // Chargement de la liste UNIQUEMENT une fois authentifié
  // (les routes /items exigent un token de session valide).
  useEffect(() => {
    if (authStatus === "authenticated") {
      load();
      trackPageView(); // MYS-16 : compte la visite (beacon vers l'API)
    }
  }, [authStatus, load]);

  // --- Recherche : filtre local par nom OU catégorie ---
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (it) => it.name.toLowerCase().includes(q) || categoryOf(it).toLowerCase().includes(q)
    );
  }, [items, query]);

  // --- CRUD : create / update / delete (mêmes appels API qu'avant) ---

  function openAddDialog() {
    setEditing(null);
    setDialogOpen(true);
  }

  function openEditDialog(item: Item) {
    setEditing(item);
    setDialogOpen(true);
  }

  // Soumission du formulaire (ajout ou modification).
  // La catégorie choisie est stockée dans `description` (voir categories.ts).
  async function handleSubmit(data: { name: string; category: Category }) {
    setSaving(true);
    try {
      if (editing) {
        const updated = await updateItem(editing.id, { name: data.name, description: data.category });
        setItems((prev) => prev.map((it) => (it.id === updated.id ? updated : it)));
      } else {
        const created = await createItem({ name: data.name, description: data.category });
        setItems((prev) => [created, ...prev]);
      }
      setDialogOpen(false);
      setEditing(null);
    } catch {
      // En cas d'erreur d'écriture, on reste sur la modale ouverte :
      // l'item n'est pas perdu, l'utilisateur peut réessayer.
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(item: Item) {
    try {
      await deleteItem(item.id);
      setItems((prev) => prev.filter((it) => it.id !== item.id));
    } catch {
      // Échec de suppression : on recharge la liste pour rester
      // synchronisé avec le serveur
      load(true);
    }
  }

  const loading = status === "loading";

  // Écran de connexion tant que l'utilisateur n'est pas "connecté"
  // (simulation — la vraie auth arrive après validation du design Stitch)
  // Vérification de la session en cours (token stocké) : écran neutre
  if (authStatus === "checking") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background" aria-label="Chargement">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-outline-variant border-t-primary" />
      </div>
    );
  }

  // Non connecté → écran de connexion avec les vrais profils de l'API
  if (authStatus === "anonymous") {
    return <LoginPage accounts={accounts} onLogin={handleLogin} />;
  }

  return (
    <div className="flex min-h-screen flex-col bg-background">
      {/* Barre d'application sticky (logo, recherche desktop, thème, + Ajouter) */}
      <AppBar
        search={query}
        onSearchChange={setQuery}
        searchDisabled={loading}
        onAdd={openAddDialog}
        addDisabled={loading}
        addBusy={loading}
        onLogout={handleLogout}
        userName={user?.name}
      />

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-4 px-4 py-4 md:gap-6 md:px-8 md:py-8">
        {/* Recherche pleine largeur sur mobile (sous l'app bar) */}
        <SearchBar value={query} onChange={setQuery} disabled={loading} />

        {/* Titre de section + compteur (maquette : "Items" + badge numérique) */}
        <div className="flex items-center justify-between gap-4 pt-1">
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-semibold text-on-surface max-md:text-base">Items</h1>
            {loading ? (
              // Badge compteur en skeleton pendant le chargement (maquette *-loading)
              <Skeleton className="h-6 w-8 rounded-full" />
            ) : (
              <span
                role="status"
                aria-label={`${filtered.length} item${filtered.length > 1 ? "s" : ""}`}
                className="inline-flex h-6 min-w-[24px] items-center justify-center rounded-full bg-primary-container px-2 text-xs font-semibold tabular-nums text-on-primary-container"
              >
                {filtered.length}
              </span>
            )}
          </div>
          <p className="text-sm text-on-surface-variant max-md:hidden">
            {loading ? "Chargement de votre collection..." : "Collection personnelle organisée par catégorie"}
          </p>
          <span className="text-sm text-on-surface-variant md:hidden">Triés par plus récent</span>
        </div>

        {/* --- Contenu selon l'état --- */}
        {loading ? (
          <LoadingState />
        ) : status === "error" ? (
          <ErrorState onRetry={() => load(true)} busy={reloadBusy} />
        ) : (
          <section aria-label="Liste des items">
            {/* Desktop : tableau */}
            <div className="hidden md:block">
              <ItemsTable items={filtered} onEdit={openEditDialog} onDelete={handleDelete}>
                {filtered.length === 0 && <EmptyState onAdd={openAddDialog} />}
              </ItemsTable>
            </div>
            {/* Mobile : cartes */}
            <div className="flex flex-col gap-2 md:hidden">
              <ItemsCards items={filtered} onEdit={openEditDialog} onDelete={handleDelete} />
              {filtered.length === 0 && <EmptyState onAdd={openAddDialog} />}
            </div>
          </section>
        )}
      </main>

      {/* Modale d'ajout / édition (desktop) ou bottom sheet (mobile) */}
      <ItemDialog
        open={dialogOpen}
        editing={editing}
        saving={saving}
        onClose={() => {
          setDialogOpen(false);
          setEditing(null);
        }}
        onSubmit={handleSubmit}
      />
    </div>
  );
}
