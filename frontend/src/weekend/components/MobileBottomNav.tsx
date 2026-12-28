// ============================================================
// frontend/src/weekend/components/MobileBottomNav.tsx — Navigation mobile.
//
// Barre fixe inspirée de la maquette Stitch, limitée aux petits écrans.
// Les six liens ciblent les sections existantes et l'entrée active suit le scroll.
// ============================================================

import { type MouseEvent } from "react";

import { cn } from "@/lib/utils";

import { WEEKEND_NAV_ITEMS, useWeekendNavigation } from "../useWeekendNavigation";
import type { WeekendSectionId } from "../useWeekendNavigation";

/** Barre de navigation fixe pour mobile, avec ancres et section active. */
export function MobileBottomNav() {
  const { activeId, navigate } = useWeekendNavigation();

  /** Ouvre en douceur la section et conserve l'ancre dans l'URL sans saut brusque. */
  function handleNavigate(event: MouseEvent<HTMLAnchorElement>, id: WeekendSectionId) {
    event.preventDefault();
    navigate(id);
  }

  return (
    <nav
      id="mobile-bottom-nav"
      aria-label="Navigation rapide mobile"
      className="md:hidden fixed inset-x-0 bottom-0 z-40 border-t border-outline-variant bg-surface-lowest/90 backdrop-blur-md"
    >
      <div className="grid grid-cols-6 items-center px-1 py-1.5">
        {WEEKEND_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeId === item.id;
          return (
            <a
              key={item.id}
              href={`#${item.id}`}
              onClick={(event) => handleNavigate(event, item.id)}
              aria-current={isActive ? "location" : undefined}
              className={cn(
                "flex min-h-[48px] min-w-0 flex-col items-center justify-center gap-1 rounded-lg px-0.5 py-1 text-[9px] font-medium tracking-tight transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring min-[360px]:text-[10px] sm:text-[11px]",
                isActive
                  ? "bg-primary/10 text-primary"
                  : "text-on-surface-variant hover:bg-accent hover:text-on-surface",
              )}
            >
              <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span className="max-w-full whitespace-nowrap text-center leading-tight">{item.label}</span>
            </a>
          );
        })}
      </div>
    </nav>
  );
}
