// ============================================================
// frontend/src/weekend/WeekendPage.tsx — Page collaborative du gîte.
//
// Cette page est montée séparément depuis main.tsx sur la route /weekend.
// Elle ne charge jamais l'application authentifiée items : chaque participant
// utilise simplement son nom. L'état complet, couleurs comprises, est partagé
// via l'API /api/weekend. Les participants sont recalculés depuis les inscriptions.
// ============================================================

import { useMemo } from "react";
import { ArrowLeft, Home, MapPin, Moon, Sun, Users } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/lib/theme";

import { getParticipants } from "./data";
import { ParticipantColorProvider } from "./ParticipantColorContext";
import { useParticipantColors } from "./useParticipantColors";
import { useWeekendRemoteData } from "./useWeekendRemoteData";
import { CarpoolSection } from "./components/CarpoolSection";
import { MaterialSection } from "./components/MaterialSection";
import { MobileBottomNav } from "./components/MobileBottomNav";
import { ParticipantsSection } from "./components/ParticipantsSection";
import { ActivitiesSection } from "./components/ActivitiesSection";
import { MealsSection } from "./components/MealsSection";
import { DrinksSection } from "./components/DrinksSection";
import { RoomsSection } from "./components/RoomsSection";

/** Page autonome du séjour, accessible sans connexion. */
export default function WeekendPage() {
  const { data, setData, isReady, error: syncError } = useWeekendRemoteData();
  const [theme, toggleTheme] = useTheme();

  // useMemo recalcule les participants uniquement quand une inscription change.
  // Les suggestions des champs « Ton nom » utilisent exactement cette liste.
  const participants = useMemo(() => getParticipants(data), [data]);
  const colorAssignments = useParticipantColors(
    participants,
    data.participantColors,
    (colors) => setData((previous) => ({ ...previous, participantColors: colors })),
  );
  const sectionProps = { data, setData, names: participants };

  return (
    <ParticipantColorProvider assignments={colorAssignments}>
    <div className="min-h-screen bg-background pb-24 text-foreground md:pb-0">
      <header className="border-b border-outline-variant bg-surface-lowest">
        <div className="mx-auto w-full max-w-6xl px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between gap-3">
            <a
              href="/"
              className="inline-flex items-center gap-2 rounded-md text-sm font-semibold text-on-surface-variant transition-colors hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <Home className="h-4 w-4" aria-hidden="true" />
              myStack
            </a>
          </div>

          <div className="mt-6 flex flex-col gap-5 sm:mt-8 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <Badge variant="secondary" className="mb-3">Séjour collaboratif</Badge>
              <h1 className="text-3xl font-bold tracking-tight text-on-surface sm:text-4xl">Week-end au gîte</h1>
              <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-on-surface-variant">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-primary" aria-hidden="true" />
                  Soullans, Vendée
                </span>
                <span>du 31 décembre au 3 janvier</span>
                <span className="inline-flex items-center gap-1.5">
                  <Users className="h-4 w-4 text-primary" aria-hidden="true" />
                  {participants.length} participant(s) inscrit(s)
                </span>
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-end gap-2 self-end sm:gap-3">
              <p className="max-w-sm text-sm leading-relaxed text-on-surface-variant">
                Un seul espace pour organiser les couchages, les repas, les trajets et le matériel.
              </p>
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="shrink-0"
                onClick={toggleTheme}
                aria-label={theme === "dark" ? "Passer au thème clair" : "Passer au thème sombre"}
                title={theme === "dark" ? "Thème clair" : "Thème sombre"}
              >
                {theme === "dark" ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
              </Button>
              <a
                href="https://www.airbnb.com/l/u8qLSDsP"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Ouvrir l'annonce Airbnb du gîte"
                title="Annonce Airbnb du gîte"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-outline-variant text-on-surface-variant transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Home className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </div>

          <nav aria-label="Sections du week-end" className="mt-6 hidden flex-wrap gap-2 md:flex">
            {[
              ["#participants", "Participants"],
              ["#chambres", "Chambres & lits"],
              ["#repas", "Repas & cuisine"],
              ["#boissons", "Boissons"],
              ["#activites", "Activités"],
              ["#covoiturage", "Covoiturage"],
              ["#materiel", "Matériel"],
            ].map(([href, label]) => (
              <a
                key={href}
                href={href}
                className="rounded-full border border-outline-variant bg-background px-3 py-1.5 text-xs font-medium text-on-surface-variant transition-colors hover:border-primary/50 hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {label}
              </a>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {!isReady && (
          <p role="status" className="rounded-lg border border-outline-variant bg-surface-lowest p-3 text-sm text-on-surface-variant">
            Connexion à la base partagée… La page reste utilisable.
          </p>
        )}
        {syncError && (
          <p role="alert" className="rounded-lg border border-outline-variant bg-surface-lowest p-3 text-sm text-error">
            {syncError} Une nouvelle tentative sera faite automatiquement.
          </p>
        )}
        <ParticipantsSection participants={participants} />
        <RoomsSection {...sectionProps} />
        <MealsSection {...sectionProps} />
        <DrinksSection {...sectionProps} />
        <ActivitiesSection {...sectionProps} />
        <CarpoolSection {...sectionProps} />
        <MaterialSection {...sectionProps} />
      </main>

      <footer className="border-t border-outline-variant px-4 py-6 text-center text-xs text-on-surface-variant">
        Week-end au gîte · état partagé via Supabase · myStack
      </footer>
      <MobileBottomNav />
    </div>
    </ParticipantColorProvider>
  );
}
