// ============================================================
// frontend/src/components/ui/skeleton.tsx — Composant Skeleton
// (même rôle que le Skeleton shadcn/ui, mais avec l'animation
// "shimmer" des maquettes Stitch *-loading au lieu de animate-pulse).
//
// Utilisation : <Skeleton className="h-4 w-64" /> pour un bloc de
// chargement factice. La classe .skeleton-shimmer (définie dans
// index.css) fait balayer un dégradé sur l'élément.
// ============================================================

import { cn } from "@/lib/utils";

function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("skeleton-shimmer rounded", className)} aria-hidden="true" {...props} />;
}

export { Skeleton };
