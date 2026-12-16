// ============================================================
// frontend/src/components/SearchBar.tsx — Champ de recherche
// pleine largeur, affiché sous l'app bar sur MOBILE uniquement
// (sur desktop, la recherche est centrée dans l'app bar, comme
// la maquette Stitch).
// ============================================================

import { Search } from "lucide-react";

import { Input } from "@/components/ui/input";

import { cn } from "@/lib/utils";

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}

export function SearchBar({ value, onChange, disabled }: SearchBarProps) {
  return (
    <div className="relative w-full md:hidden">
      {/* Label invisible mais lu par les lecteurs d'écran (a11y) */}
      <label htmlFor="search-input-mobile" className="sr-only">
        Rechercher des items ou des catégories
      </label>
      <span
        className={cn(
          "pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 flex items-center",
          disabled ? "text-on-surface-variant" : "text-outline"
        )}
        aria-hidden="true"
      >
        <Search className="h-5 w-5" />
      </span>
      <Input
        id="search-input-mobile"
        type="search"
        placeholder="Rechercher des items ou catégories..."
        value={value}
        disabled={disabled}
        aria-disabled={disabled || undefined}
        onChange={(e) => onChange(e.target.value)}
        className={cn(
          // Cible tactile >= 44px sur mobile (maquette + contrainte Nathan)
          "min-h-[44px] w-full rounded border-outline-variant bg-surface-lowest pl-11 pr-3.5 py-2.5 shadow-sm hover:border-outline focus:border-primary focus-visible:ring-2 focus-visible:ring-primary/20",
          disabled && "cursor-not-allowed bg-surface-container text-on-surface-variant"
        )}
      />
    </div>
  );
}
