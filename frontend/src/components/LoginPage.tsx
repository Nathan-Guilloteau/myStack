// ============================================================
// frontend/src/components/LoginPage.tsx — Écran d'accueil / connexion.
//
// Fidèle aux maquettes Stitch du 23/12/2026 :
//  - CLAIR  « Corail & Azur »  : canvas #FFF9F7, Nathan = azure,
//    Mélanie = coral, police Nunito, logo en pill
//  - SOMBRE « Charbon & Néon » : canvas #111318, Nathan = cyan,
//    Mélanie = pink, police Plus Jakarta Sans, carte code arrondie
//
// Structure (maquettes mobile) :
//  - header grid [44px_1fr_44px] : logo centré + bouton thème rond
//  - titre "Bienvenue, qui es-tu ?" + sous-titre
//  - profils CÔTE À CÔTE (grid 2), chacun avec SA couleur d'accent,
//    ring-2 dans sa couleur quand sélectionné
//  - "Code secret de {profil}" + 4 dots (couleur du profil actif)
//  - pavé 3×4 (touches key-bg, "Effacer" en texte, ⌫)
//  - auto-submit au 4ème chiffre, clavier physique (0-9/Backspace/Escape)
//
// Desktop : le tout dans un panel centré max-w-440px (maquette web).
// La "connexion" reste simulée (validation du design).
// ============================================================

import { useCallback, useEffect, useState } from "react";

import { Moon, Sun } from "lucide-react";

import { useTheme } from "@/lib/theme";

import { cn } from "@/lib/utils";

/** Couleur d'accent d'un profil (maquettes : Nathan=azure/cyan, Mélanie=coral/pink). */
type ProfileAccent = "nathan" | "melanie";

export interface LoginAccount {
  id: string;
  /** Identifiant BDD passé à POST /auth/login. */
  accountId: number;
  name: string;
  accent: ProfileAccent;
}

const DEFAULT_ACCOUNTS: LoginAccount[] = [
  { id: "nathan", accountId: 1, name: "Nathan", accent: "nathan" },
  { id: "melanie", accountId: 2, name: "Mélanie", accent: "melanie" },
];

const PIN_LENGTH = 4;

/** Classes Tailwind en dur par accent (pour le JIT Tailwind). */
const ACCENT_CLASSES: Record<
  ProfileAccent,
  { ring: string; ringHover: string; avatar: string; dot: string; focus: string }
> = {
  nathan: {
    ring: "ring-accent-nathan",
    ringHover: "hover:ring-accent-nathan/50",
    avatar: "bg-accent-nathan-soft text-accent-nathan",
    dot: "bg-accent-nathan",
    focus: "focus-visible:ring-accent-nathan",
  },
  melanie: {
    ring: "ring-accent-melanie",
    ringHover: "hover:ring-accent-melanie/50",
    avatar: "bg-accent-melanie-soft text-accent-melanie",
    dot: "bg-accent-melanie",
    focus: "focus-visible:ring-accent-melanie",
  },
};

interface LoginPageProps {
  accounts?: LoginAccount[];
  /**
   * Tente la connexion réelle (API). Résout true si le PIN est bon,
   * false sinon (→ affichage de l'état erreur "Code incorrect").
   */
  onLogin: (account: LoginAccount, pin: string) => Promise<boolean>;
}

/** Icône "stack" (3 couches) des maquettes. */
function StackLogo({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m12 3 9 4.5-9 4.5-9-4.5Z" />
      <path d="m3 12 9 4.5 9-4.5" />
      <path d="m3 16.5 9 4.5 9-4.5" />
    </svg>
  );
}

/** Icônes de profil des maquettes (Nathan simple, Mélanie avec cheveux). */
function ProfileIconSvg({ accent, className }: { accent: ProfileAccent; className?: string }) {
  if (accent === "nathan") {
    return (
      <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="8.5" r="3.5" />
        <path d="M5.5 20a6.5 6.5 0 0 1 13 0" />
      </svg>
    );
  }
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="8.5" r="3.2" />
      <path d="M7.5 13c0-4.2 1.8-7 4.5-7s4.5 2.8 4.5 7" />
      <path d="M6 20c.8-3 3.2-4.8 6-4.8s5.2 1.8 6 4.8" />
    </svg>
  );
}

function BackspaceIcon({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M21 4H8l-7 8 7 8h13a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2Z" />
      <path d="m18 9-6 6" />
      <path d="m12 9 6 6" />
    </svg>
  );
}

export function LoginPage({ accounts = DEFAULT_ACCOUNTS, onLogin }: LoginPageProps) {
  const [theme, toggleTheme] = useTheme();
  const isDark = theme === "dark";
  const [selectedId, setSelectedId] = useState<string>(accounts[0]?.id ?? "");
  const [pin, setPin] = useState("");
  const [error, setError] = useState(false);

  const selected = accounts.find((a) => a.id === selectedId) ?? accounts[0];
  const selectedAccent = ACCENT_CLASSES[selected?.accent ?? "nathan"];

  const selectAccount = useCallback(
    (id: string) => {
      if (id === selectedId) return;
      setSelectedId(id);
      setPin("");
      setError(false);
    },
    [selectedId]
  );

  const pressDigit = useCallback((d: string) => {
    setError(false);
    setPin((p) => (p.length < PIN_LENGTH ? p + d : p));
  }, []);

  const pressBackspace = useCallback(() => {
    setError(false);
    setPin((p) => p.slice(0, -1));
  }, []);

  const pressClear = useCallback(() => {
    setError(false);
    setPin("");
  }, []);

  // Au 4ème chiffre : tentative de connexion réelle (API).
  // Si le PIN est refusé → état erreur (dots rouges + shake + message).
  useEffect(() => {
    if (pin.length === PIN_LENGTH && selected) {
      const p = pin;
      const acc = selected;
      const t = setTimeout(async () => {
        try {
          const ok = await onLogin(acc, p);
          if (!ok) {
            setError(true);
            setPin("");
          }
        } catch {
          setError(true);
          setPin("");
        }
      }, 400);
      return () => clearTimeout(t);
    }
  }, [pin, selected, onLogin]);

  // Clavier physique : 0-9, Backspace, Escape (maquettes)
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (/^[0-9]$/.test(e.key)) pressDigit(e.key);
      else if (e.key === "Backspace") pressBackspace();
      else if (e.key === "Escape") pressClear();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [pressDigit, pressBackspace, pressClear]);

  const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];
  const submitting = pin.length === PIN_LENGTH;

  const keypadBtn =
    "h-14 rounded-2xl border border-outline-variant bg-surface-container text-lg font-bold tabular-nums text-on-surface transition-all hover:border-primary/50 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary";

  return (
    <div className="font-login flex min-h-screen flex-col bg-background text-on-surface antialiased">
      <main className="flex flex-1 items-center justify-center px-6 py-9">
        {/* Panel : pleine largeur sur mobile (maquette 390px), carte centrée sur desktop */}
        <div className="flex w-full max-w-[390px] flex-col justify-between gap-7 md:max-w-[440px] md:rounded-3xl md:border md:border-outline-variant md:bg-surface-lowest md:p-8 md:shadow-lg">
          {/* --- Header : logo centré + bouton thème rond (maquettes) --- */}
          <header className="flex flex-col items-center gap-3 text-center">
            <div className="grid w-full grid-cols-[44px_1fr_44px] items-center">
              <div className="h-11 w-11" aria-hidden="true" />
              {/* Logo : pill blanche en clair, pastille cyan-soft en sombre */}
              <div className="flex items-center justify-center gap-2 justify-self-center rounded-full bg-surface-lowest px-4 py-1.5 shadow-sm dark:bg-transparent dark:p-0 dark:shadow-none">
                <span
                  className="flex h-6 w-6 items-center justify-center rounded-full bg-primary-container text-primary dark:h-8 dark:w-8 dark:ring-1 dark:ring-primary/40"
                  aria-hidden="true"
                >
                  <StackLogo className="h-3.5 w-3.5 dark:h-4 dark:w-4" />
                </span>
                <span className="text-sm font-extrabold tracking-tight text-on-surface dark:text-base dark:font-bold">
                  myStack
                </span>
              </div>
              {/* Bouton thème rond (maquettes) */}
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={isDark ? "Passer au thème clair" : "Passer au thème sombre"}
                title="Changer de thème"
                aria-pressed={isDark}
                className="flex h-11 w-11 items-center justify-center justify-self-end rounded-full border border-outline-variant bg-surface-lowest text-on-surface-variant shadow-sm transition-colors hover:text-on-surface hover:border-primary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                {isDark ? <Sun className="h-[18px] w-[18px]" aria-hidden="true" /> : <Moon className="h-[18px] w-[18px]" aria-hidden="true" />}
              </button>
            </div>

            <div className="flex flex-col gap-1">
              <h1 className="text-2xl font-extrabold tracking-tight text-on-surface dark:font-bold">
                Bienvenue
              </h1>
              <p className="text-sm font-medium text-on-surface-variant dark:hidden">
                Choisis ton profil pour commencer
              </p>
              <p className="hidden text-sm text-on-surface-variant dark:block">
                Touche ton avatar puis entre ton code
              </p>
            </div>
          </header>

          {/* --- Profils CÔTE À CÔTE, chacun avec sa couleur (maquettes) --- */}
          <section aria-label="Choix du profil">
            <div role="radiogroup" aria-label="Profils" className="grid grid-cols-2 gap-3.5">
              {accounts.map((account) => {
                const isSelected = account.id === selectedId;
                const accent = ACCENT_CLASSES[account.accent];
                return (
                  <button
                    key={account.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => selectAccount(account.id)}
                    className={cn(
                      "flex flex-col items-center justify-center gap-2.5 rounded-3xl bg-surface-lowest p-4 text-center transition-all focus-visible:outline-none focus-visible:ring-2",
                      accent.focus,
                      isSelected
                        ? cn("shadow-lg ring-2", accent.ring)
                        : cn("shadow-sm ring-1 ring-outline-variant", accent.ringHover)
                    )}
                  >
                    <span
                      className={cn(
                        "flex h-12 w-12 items-center justify-center rounded-2xl dark:rounded-full",
                        accent.avatar
                      )}
                      aria-hidden="true"
                    >
                      <ProfileIconSvg accent={account.accent} className="h-6 w-6" />
                    </span>
                    <span className="text-lg font-extrabold text-on-surface dark:text-base dark:font-bold">
                      {account.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* --- Code secret + pavé (carte arrondie en sombre, aéré en clair) --- */}
          <section
            aria-label="Saisie du code secret"
            className="flex flex-col items-center gap-5 pb-2 dark:rounded-3xl dark:border dark:border-outline-variant dark:bg-surface-lowest dark:p-5 dark:shadow-lg dark:pb-5"
          >
            <div className="flex flex-col items-center gap-2.5 dark:gap-2.5">
              <p className="text-sm font-bold text-on-surface-variant dark:text-xs dark:font-semibold" aria-live="polite">
                {selected ? `Code secret de ${selected.name}` : "Code secret"}
              </p>

              {/* 4 dots : couleur du profil actif quand remplis (maquettes) */}
              <div
                className={cn("flex items-center justify-center gap-3.5", error && "animate-shake")}
                role="status"
                aria-label={`${pin.length} sur ${PIN_LENGTH} chiffres saisis`}
              >
                {Array.from({ length: PIN_LENGTH }).map((_, i) => (
                  <span
                    key={i}
                    aria-hidden="true"
                    className={cn(
                      "h-3.5 w-3.5 rounded-full transition-colors",
                      error
                        ? "bg-error"
                        : i < pin.length
                          ? selectedAccent.dot
                          : "bg-outline-variant"
                    )}
                  />
                ))}
              </div>
            </div>

            {/* --- Pavé 3×4 (maquettes) --- */}
            <div className="grid w-full grid-cols-3 gap-2.5" role="group" aria-label="Pavé numérique">
              {keys.map((k) => (
                <button key={k} type="button" onClick={() => pressDigit(k)} className={keypadBtn}>
                  {k}
                </button>
              ))}
              <button
                type="button"
                onClick={pressClear}
                className="h-14 rounded-2xl bg-transparent text-xs font-semibold text-on-surface-variant transition-colors hover:bg-surface-container hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                Effacer
              </button>
              <button type="button" onClick={() => pressDigit("0")} className={keypadBtn}>
                0
              </button>
              <button
                type="button"
                onClick={pressBackspace}
                aria-label="Effacer le dernier chiffre"
                className="flex h-14 items-center justify-center rounded-2xl bg-transparent text-on-surface-variant transition-colors hover:bg-surface-container hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <BackspaceIcon className="h-5 w-5" />
              </button>
            </div>

            {/* Message d'état : erreur de code ou connexion en cours (aria-live) */}
            <p
              className={cn("h-4 text-center text-xs font-medium", error ? "text-error" : "text-primary")}
              aria-live="polite"
            >
              {error
                ? "Code incorrect"
                : submitting && selected
                  ? `Connexion pour ${selected.name}…`
                  : ""}
            </p>
          </section>
        </div>
      </main>
      {/* Accès direct à la page collaborative, volontairement sans connexion. */}
      <a
        href="/weekend"
        className="mx-auto mb-6 rounded-md px-3 py-2 text-center text-sm font-medium text-on-surface-variant underline-offset-4 transition-colors hover:text-on-surface hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        Week-end au gîte — sans connexion
      </a>
    </div>
  );
}
