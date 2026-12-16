// ============================================================
// frontend/src/components/States.tsx — États spéciaux de la liste,
// fidèles aux écrans Stitch dédiés :
//  - LoadingState  → écran *-loading  (skeletons shimmer)
//  - ErrorState    → écran *-error    (panneau + bouton Réessayer)
//  - EmptyState    → état vide de la maquette (icône + CTA sur mobile)
// ============================================================

import { AlertCircle, PackageOpen, RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

// ------------------------------------------------------------
// LoadingState : imite la structure de la liste avec des blocs
// shimmer (Skeleton) — en desktop on rend des lignes de tableau,
// en mobile des cartes. aria-busy signale l'état aux lecteurs
// d'écran.
// ------------------------------------------------------------
export function LoadingState() {
  return (
    <div aria-busy="true" aria-label="Chargement des items">
      {/* Squelette de la table (desktop) */}
      <div className="hidden overflow-hidden rounded-lg border border-outline-variant bg-surface-lowest shadow-sm md:block">
        <div className="border-b border-outline-variant bg-surface-low px-6 py-3.5">
          <Skeleton className="h-3 w-2/3" />
        </div>
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="flex items-center gap-6 border-b border-surface-high px-6 py-4 last:border-0">
            <Skeleton className="h-4 w-[44%] max-w-full" />
            <Skeleton className="h-6 w-24 rounded-full" />
            <Skeleton className="h-4 w-24" />
            <Skeleton className="ml-auto h-8 w-20 rounded" />
          </div>
        ))}
      </div>
      {/* Squelette des cartes (mobile) */}
      <ul className="flex flex-col gap-2 md:hidden">
        {[0, 1, 2, 3].map((i) => (
          <li
            key={i}
            className="flex flex-col gap-3 rounded-lg border border-outline-variant bg-surface-lowest p-4 shadow-sm"
          >
            <Skeleton className="h-4 w-3/4" />
            <div className="flex items-center gap-2">
              <Skeleton className="h-6 w-20 rounded-full" />
              <Skeleton className="h-4 w-24" />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ------------------------------------------------------------
// ErrorState : panneau d'erreur de la maquette *-error.
// role="alert" + aria-live="polite" : annoncé automatiquement
// par les lecteurs d'écran. Le bouton relance le chargement.
// ------------------------------------------------------------
export function ErrorState({ onRetry, busy }: { onRetry: () => void; busy?: boolean }) {
  return (
    <div className="w-full overflow-hidden rounded-lg border border-outline-variant bg-surface-lowest shadow-sm">
      <div role="alert" aria-live="polite" className="flex flex-col items-center justify-center gap-4 px-8 py-16 text-center">
        <div
          className="flex h-12 w-12 items-center justify-center rounded-full bg-error-container text-on-error-container"
          aria-hidden="true"
        >
          <AlertCircle className="h-6 w-6" />
        </div>
        <div className="flex max-w-md flex-col items-center gap-1">
          <h2 className="text-lg font-semibold text-on-surface">Impossible de charger les items</h2>
          <p className="text-sm text-on-surface-variant">
            Le serveur est injoignable (réseau ou erreur serveur). Vérifiez votre connexion puis réessayez.
          </p>
        </div>
        <Button
          type="button"
          onClick={onRetry}
          disabled={busy}
          aria-busy={busy || undefined}
          className="mt-1 min-h-[44px] bg-primary text-on-primary shadow-sm hover:bg-on-primary-container hover:text-on-primary-container focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 active:scale-[0.98]"
        >
          <RotateCcw className={busy ? "animate-spin" : undefined} aria-hidden="true" />
          Réessayer
        </Button>
      </div>
    </div>
  );
}

// ------------------------------------------------------------
// EmptyState : état vide de la maquette (aucun item ou recherche
// sans résultat). Sur mobile, la maquette ajoute un gros CTA
// "Ajouter un item" ; sur desktop elle reste plus sobre.
// ------------------------------------------------------------
export function EmptyState({ onAdd }: { onAdd: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 px-6 py-12 text-center max-md:rounded-lg max-md:border max-md:border-outline-variant max-md:bg-surface-lowest max-md:shadow-sm md:py-12">
      {/* Desktop : icône simple ; Mobile : grande pastille primary-container */}
      <div
        className="flex h-20 w-20 items-center justify-center rounded-full bg-primary-container text-on-primary-container md:h-12 md:w-12"
        aria-hidden="true"
      >
        <PackageOpen className="h-10 w-10 md:h-6 md:w-6" />
      </div>
      <div className="flex flex-col gap-1">
        <h2 className="text-base font-semibold text-on-surface">Aucun item trouvé</h2>
        <p className="max-w-prose text-sm text-on-surface-variant">
          Essayez un autre terme de recherche ou ajoutez un nouvel item à votre stack.
        </p>
      </div>
      {/* CTA visible surtout sur mobile (maquette), caché en desktop */}
      <Button
        type="button"
        onClick={onAdd}
        className="min-h-[44px] bg-primary text-on-primary shadow-sm hover:bg-on-primary-container hover:text-on-primary-container focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 active:scale-[0.98] md:hidden"
      >
        Ajouter un item
      </Button>
    </div>
  );
}
