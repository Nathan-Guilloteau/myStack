// ============================================================
// frontend/src/weekend/components/NameField.tsx — Champ « Ton nom ».
//
// Ce composant réutilisable conserve le datalist natif et ajoute un bouton
// chevron à droite sur desktop. Sur mobile, un select natif compact ouvre le
// picker système, non clippé par une Dialog parente. Tous les participants
// sont proposés et la sélection remplit le champ texte.
// L'option `showBadge` ajoute une étiquette colorée SOUS l'input.
// L'option `onCommit` valide le nom à la sortie du champ ou après un choix.
// ============================================================

import { useEffect, useId, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import { PersonBadge } from "./PersonBadge";

interface NameFieldProps {
  value: string;
  onChange: (value: string) => void;
  /** Valide le nom à la sortie du champ ou après un choix dans la liste. */
  onCommit?: (value: string) => void;
  names: string[];
  label?: string;
  placeholder?: string;
  required?: boolean;
  /** Affiche le nom courant aussi sous forme d'étiquette colorée. */
  showBadge?: boolean;
  /** Retire cette affectation précise quand on clique sur la croix du badge. */
  onRemoveBadge?: () => void;
  badgeRemoveLabel?: string;
  /** Mode compact sans label visible pour les lignes de liste. */
  compact?: boolean;
  className?: string;
}

/** Champ texte simple avec suggestions et liste déroulante des participants. */
export function NameField({
  value,
  onChange,
  onCommit,
  names,
  label = "Ton nom",
  placeholder = "Ton nom",
  required = false,
  showBadge = false,
  onRemoveBadge,
  badgeRemoveLabel,
  compact = false,
  className = "",
}: NameFieldProps) {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  // useId garantit un identifiant unique même si plusieurs champs sont affichés.
  const inputId = useId();
  const listId = `${inputId}-participants`;
  const dropdownId = `${inputId}-dropdown`;

  // Ferme la liste au clic extérieur ou avec Échap, sans toucher au champ.
  useEffect(() => {
    if (!dropdownOpen) return;

    function handlePointerDown(event: PointerEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setDropdownOpen(false);
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [dropdownOpen]);

  function selectName(name: string) {
    onChange(name);
    onCommit?.(name);
    setDropdownOpen(false);
  }

  return (
    <div ref={containerRef} className={`flex min-w-0 flex-col gap-1.5 ${className}`}>
      {!compact && <Label htmlFor={inputId}>{label}</Label>}
      <div className="relative flex min-w-0 items-center gap-1">
        <Input
          id={inputId}
          list={listId}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onBlur={(event) => {
            // Un clic dans la liste sera validé par selectName, pas par le blur.
            const nextTarget = event.relatedTarget as Node | null;
            if (nextTarget && containerRef.current?.contains(nextTarget)) return;
            onCommit?.(event.currentTarget.value);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter" && onCommit) {
              event.preventDefault();
              onCommit(event.currentTarget.value);
            }
          }}
          placeholder={placeholder}
          required={required}
          autoComplete="off"
          aria-label={compact ? label : undefined}
          className={`min-w-0 flex-1 bg-surface-lowest ${compact ? "h-7 px-1.5 text-[11px] sm:h-8 sm:px-2 sm:text-xs" : ""}`}
        />
        <button
          type="button"
          onClick={() => setDropdownOpen((current) => !current)}
          aria-label={`Choisir un participant pour ${label}`}
          aria-expanded={dropdownOpen}
          aria-haspopup="listbox"
          aria-controls={dropdownOpen ? dropdownId : undefined}
          className={`hidden shrink-0 items-center justify-center rounded-md border border-input bg-surface-lowest text-on-surface-variant transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring sm:inline-flex ${compact ? "h-7 w-7 sm:h-8 sm:w-8" : "h-9 w-9"}`}
        >
          <ChevronDown
            className={`h-4 w-4 transition-transform ${dropdownOpen ? "rotate-180" : ""}`}
            aria-hidden="true"
          />
        </button>

        {/* Mobile : le picker natif échappe au clipping de la Dialog parente. */}
        <select
          aria-label={`Choisir un participant pour ${label}`}
          title="Choisir un participant"
          value={names.includes(value) ? value : ""}
          onChange={(event) => {
            const name = event.target.value;
            if (name) selectName(name);
          }}
          className="h-9 w-9 shrink-0 cursor-pointer rounded-md border border-input bg-surface-lowest px-1 text-sm text-on-surface-variant shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring sm:hidden"
        >
          <option value="">{names.length > 0 ? "…" : "Aucun participant"}</option>
          {names.map((name) => (
            <option key={name} value={name}>{name}</option>
          ))}
        </select>

        {dropdownOpen && (
          <div
            id={dropdownId}
            role="listbox"
            aria-label="Participants existants"
            className="absolute right-0 top-full z-50 mt-1 hidden max-h-56 w-56 max-w-[calc(100vw-2rem)] overflow-y-auto rounded-md border border-outline-variant bg-surface-lowest p-1 shadow-lg sm:block"
          >
            {names.length > 0 ? (
              names.map((name) => (
                <button
                  key={name}
                  type="button"
                  role="option"
                  aria-selected={value === name}
                  onClick={() => selectName(name)}
                  className="flex w-full items-center rounded px-2 py-1.5 text-left text-sm hover:bg-accent focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                >
                  {name}
                </button>
              ))
            ) : (
              <p className="px-2 py-1.5 text-sm text-on-surface-variant">Aucun participant pour le moment.</p>
            )}
          </div>
        )}
      </div>
      <datalist id={listId}>
        {names.map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>
      {showBadge && (
        <PersonBadge
          name={value}
          className="self-start"
          onRemove={onRemoveBadge}
          removeLabel={badgeRemoveLabel}
        />
      )}
    </div>
  );
}
