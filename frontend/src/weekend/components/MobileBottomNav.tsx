// ============================================================
// frontend/src/weekend/components/MobileBottomNav.tsx — Navigation mobile.
//
// Barre fixe inspirée de la maquette Stitch, limitée aux petits écrans.
// Les six liens ciblent les sections existantes et l'entrée active suit le scroll.
// ============================================================

import { useEffect, useState, type MouseEvent } from "react";
import { BedDouble, CalendarDays, Car, GlassWater, Package, Utensils } from "lucide-react";

import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { id: "chambres", label: "Chambres", icon: BedDouble },
  { id: "repas", label: "Repas", icon: Utensils },
  { id: "boissons", label: "Boissons", icon: GlassWater },
  { id: "activites", label: "Activités", icon: CalendarDays },
  { id: "covoiturage", label: "Covoiturage", icon: Car },
  { id: "materiel", label: "Matériel", icon: Package },
] as const;

type SectionId = (typeof NAV_ITEMS)[number]["id"];

/** Barre de navigation fixe pour mobile, avec ancres et section active. */
export function MobileBottomNav() {
  const [activeId, setActiveId] = useState<SectionId | null>(null);

  useEffect(() => {
    const sections = NAV_ITEMS
      .map((item) => document.getElementById(item.id))
      .filter((section): section is HTMLElement => section !== null);
    if (sections.length === 0) return;

    /** Met à jour l'entrée active selon la section qui traverse le marqueur de lecture. */
    function updateActiveSection() {
      const marker = window.scrollY + window.innerHeight * 0.35;
      let current: SectionId | null = null;

      sections.forEach((section) => {
        const sectionTop = section.getBoundingClientRect().top + window.scrollY;
        if (sectionTop <= marker) current = section.id as SectionId;
      });

      // En bas de page, la dernière section peut rester sous le marqueur :
      // on la sélectionne explicitement pour éviter une entrée active oubliée.
      const pageBottom = window.innerHeight + window.scrollY;
      const documentBottom = Math.max(
        document.body.scrollHeight,
        document.documentElement.scrollHeight,
      );
      if (pageBottom >= documentBottom - 8) {
        const lastSection = sections[sections.length - 1];
        if (lastSection) current = lastSection.id as SectionId;
      }

      setActiveId(current);
    }

    updateActiveSection();
    window.addEventListener("scroll", updateActiveSection, { passive: true });
    window.addEventListener("resize", updateActiveSection);
    return () => {
      window.removeEventListener("scroll", updateActiveSection);
      window.removeEventListener("resize", updateActiveSection);
    };
  }, []);

  /** Ouvre en douceur la section et conserve l'ancre dans l'URL sans saut brusque. */
  function handleNavigate(event: MouseEvent<HTMLAnchorElement>, id: SectionId) {
    event.preventDefault();
    const section = document.getElementById(id);
    if (!section) return;
    setActiveId(id);
    section.scrollIntoView({ behavior: "smooth", block: "start" });
    window.history.replaceState(null, "", `#${id}`);
  }

  return (
    <nav
      id="mobile-bottom-nav"
      aria-label="Navigation rapide mobile"
      className="md:hidden fixed inset-x-0 bottom-0 z-40 border-t border-outline-variant bg-surface-lowest/90 backdrop-blur-md"
    >
      <div className="grid grid-cols-6 items-center px-1 py-1.5">
        {NAV_ITEMS.map((item) => {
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
