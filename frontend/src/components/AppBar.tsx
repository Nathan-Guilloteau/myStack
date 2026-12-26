// ============================================================
// frontend/src/components/AppBar.tsx — Barre d'application (haut).
//
// Maquette Stitch (desktop) : grille 3 colonnes [logo+titre | recherche
// centrée | bouton "+ Ajouter"], sticky en haut de page.
// Maquette Stitch (mobile) : barre compacte logo+titre à gauche,
// bouton "Ajouter" à droite ; la recherche passe en pleine largeur
// sous la barre (voir SearchBar rendu dans <main>).
//
// On NE fait PAS de test JS du viewport : la mise en page responsive
// est 100% CSS (classes md:*), donc elle fonctionne aussi en natif
// Capacitor sans fenêtre redimensionnable.
// ============================================================

import { BookOpen, CalendarDays, Layers, Loader2, LogOut, Moon, Plus, Search, Sun } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

import { useTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";

interface AppBarProps {
  // Recherche affichée au centre de la barre (desktop uniquement)
  search: string;
  onSearchChange: (value: string) => void;
  searchDisabled?: boolean;
  // Bouton "+ Ajouter"
  onAdd: () => void;
  addDisabled?: boolean;
  addBusy?: boolean;
  // Bouton discret de déconnexion (retour à l'écran de connexion)
  onLogout: () => void;
  /** Prénom de l'utilisateur connecté (tooltip du bouton logout). */
  userName?: string;
}

export function AppBar({ search, onSearchChange, searchDisabled, onAdd, addDisabled, addBusy, onLogout, userName }: AppBarProps) {
  const [theme, toggleTheme] = useTheme();
  const isDark = theme === "dark";

  return (
    <header className="sticky top-0 z-20 border-b border-outline-variant bg-surface-lowest">
      <div
        className={cn(
          // Mobile : flex ; Desktop : grille 3 colonnes centrées (maquette)
          "mx-auto flex w-full max-w-5xl items-center gap-3 px-4 py-3 md:grid md:grid-cols-[1fr_minmax(280px,420px)_1fr] md:gap-4 md:px-8 md:py-3.5"
        )}
      >
        {/* --- Bloc marque (gauche) : logo + titre --- */}
        <div className="flex items-center gap-2 justify-self-start">
          <div
            className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary-container text-primary shadow-sm ring-1 ring-primary/40"
            aria-hidden="true"
          >
            {/* Logo "stack" = 3 couches empilées (comme la maquette) */}
            <Layers className="h-5 w-5" strokeWidth={2} />
          </div>
          <span className="text-lg font-semibold tracking-tight text-on-surface">myStack</span>

          {/* MYS-14 : icône discrète vers le guide visiteur (doc utilisateur) */}
          <a
            href="https://github.com/Nathan-Guilloteau/myStack/blob/main/docs/USER-GUIDE.md"
            target="_blank"
            rel="noopener noreferrer"
            title="Guide utilisateur"
            aria-label="Documentation"
            className="ml-1 inline-flex h-6 w-6 items-center justify-center rounded text-on-surface-variant/60 transition-colors hover:bg-surface-container hover:text-on-surface"
          >
            <BookOpen className="h-4 w-4" strokeWidth={1.75} />
          </a>
          {/* Lien additionnel vers la page collaborative autonome, sans login. */}
          <a
            href="/weekend"
            title="Week-end au gîte"
            aria-label="Ouvrir la page Week-end au gîte"
            className="ml-1 inline-flex h-6 w-6 items-center justify-center rounded text-on-surface-variant/60 transition-colors hover:bg-surface-container hover:text-on-surface"
          >
            <CalendarDays className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </a>
        </div>

        {/* --- Recherche centrée (desktop uniquement ; en mobile elle
                est affichée en pleine largeur dans le <main>) --- */}
        <div className="relative hidden w-full justify-self-center md:block">
          <label htmlFor="search-input" className="sr-only">
            Rechercher des items
          </label>
          <SearchIcon disabled={searchDisabled} />
          <Input
            id="search-input"
            type="search"
            placeholder="Rechercher des items..."
            value={search}
            disabled={searchDisabled}
            aria-disabled={searchDisabled || undefined}
            onChange={(e) => onSearchChange(e.target.value)}
            className={cn(
              "w-full rounded border-outline-variant bg-surface-low pl-10 pr-3 py-2 hover:bg-surface-lowest focus:bg-surface-lowest focus:border-primary focus-visible:ring-2 focus-visible:ring-primary/20",
              searchDisabled && "cursor-not-allowed bg-surface-container text-on-surface-variant placeholder:text-on-surface-variant/80"
            )}
          />
        </div>

        {/* --- Bloc actions (droite) : thème (icône) + logout discret + Ajouter --- */}
        <div className="flex items-center gap-2 justify-self-end">
          {/* Toggle thème : petite icône ronde soleil/lune (maquettes Stitch) */}
          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? "Passer au thème clair" : "Passer au thème sombre"}
            title={isDark ? "Thème clair" : "Thème sombre"}
            aria-pressed={isDark}
            className="flex h-11 w-11 md:h-9 md:w-9 items-center justify-center rounded-full border border-outline-variant bg-surface-lowest text-on-surface-variant shadow-sm transition-colors hover:text-on-surface hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            {isDark ? <Sun className="h-[18px] w-[18px]" aria-hidden="true" /> : <Moon className="h-[18px] w-[18px]" aria-hidden="true" />}
          </button>
          {/* Logout discret : retour à l'écran de connexion (maquettes items) */}
          <button
            type="button"
            onClick={onLogout}
            aria-label={userName ? `Se déconnecter (${userName})` : "Se déconnecter"}
            title={userName ? `Se déconnecter (${userName})` : "Se déconnecter"}
            className="flex h-11 w-11 md:h-9 md:w-9 items-center justify-center rounded-full text-on-surface-variant/70 transition-colors hover:bg-surface-container hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            <LogOut className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
          </button>
          <Button
            type="button"
            variant="action"
            onClick={onAdd}
            disabled={addDisabled}
            aria-disabled={addDisabled || undefined}
            aria-busy={addBusy || undefined}
            className="min-h-[44px] md:min-h-0 focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 active:scale-[0.98]"
          >
            {addBusy ? (
              // État chargement : spinner à la place de l'icône + (maquette *-loading)
              <Loader2 className="animate-spin" aria-hidden="true" />
            ) : (
              <Plus aria-hidden="true" />
            )}
            <span className="hidden min-[420px]:inline">Ajouter un item</span>
            <span className="min-[420px]:hidden">Ajouter</span>
          </Button>
        </div>
      </div>
    </header>
  );
}

// Petite icône de recherche positionnée dans le champ (comme la maquette)
function SearchIcon({ disabled }: { disabled?: boolean }) {
  return (
    <span
      className={cn(
        "pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 flex items-center",
        disabled ? "text-on-surface-variant" : "text-outline"
      )}
      aria-hidden="true"
    >
      <Search className="h-[18px] w-[18px]" />
    </span>
  );
}
