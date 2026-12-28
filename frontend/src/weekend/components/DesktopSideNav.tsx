// ============================================================
// frontend/src/weekend/components/DesktopSideNav.tsx — Menu desktop.
//
// Petit panneau vertical fixe à gauche, visible uniquement sur web/desktop.
// Il réutilise les entrées, icônes et la logique du menu mobile via le hook commun.
// ============================================================

import { cn } from "@/lib/utils";

import { WEEKEND_NAV_ITEMS, useWeekendNavigation } from "../useWeekendNavigation";

/** Menu vertical flottant pour desktop, avec les mêmes sections que le mobile. */
export function DesktopSideNav() {
  const { activeId, navigate } = useWeekendNavigation();

  return (
    <nav
      id="desktop-side-nav"
      aria-label="Navigation rapide desktop"
      className="fixed left-4 top-1/2 z-40 hidden max-h-[90vh] w-40 -translate-y-1/2 flex-col gap-1 overflow-y-auto rounded-xl border border-outline-variant bg-surface-lowest/95 p-2 shadow-lg backdrop-blur-md md:flex"
    >
      {WEEKEND_NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const isActive = activeId === item.id;
        return (
          <a
            key={item.id}
            href={`#${item.id}`}
            onClick={(event) => {
              event.preventDefault();
              navigate(item.id);
            }}
            aria-current={isActive ? "location" : undefined}
            className={cn(
              "flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring",
              isActive
                ? "bg-primary/10 text-primary"
                : "text-on-surface-variant hover:bg-accent hover:text-on-surface",
            )}
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="whitespace-nowrap">{item.label}</span>
          </a>
        );
      })}
    </nav>
  );
}
