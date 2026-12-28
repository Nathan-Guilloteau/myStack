// ============================================================
// frontend/src/weekend/useWeekendNavigation.ts — Navigation partagée.
//
// Configuration unique des six sections pour les menus mobile et desktop.
// Le hook gère aussi le défilement fluide et la section active pendant le scroll.
// ============================================================

import { useCallback, useEffect, useState } from "react";
import { BedDouble, CalendarDays, Car, GlassWater, Package, Utensils } from "lucide-react";

export const WEEKEND_NAV_ITEMS = [
  { id: "chambres", label: "Chambres", icon: BedDouble },
  { id: "repas", label: "Repas", icon: Utensils },
  { id: "boissons", label: "Boissons", icon: GlassWater },
  { id: "activites", label: "Activités", icon: CalendarDays },
  { id: "covoiturage", label: "Covoiturage", icon: Car },
  { id: "materiel", label: "Matériel", icon: Package },
] as const;

export type WeekendSectionId = (typeof WEEKEND_NAV_ITEMS)[number]["id"];

interface WeekendNavigation {
  activeId: WeekendSectionId | null;
  navigate: (id: WeekendSectionId) => void;
}

/** Fournit la section active et une navigation fluide commune aux deux menus. */
export function useWeekendNavigation(): WeekendNavigation {
  const [activeId, setActiveId] = useState<WeekendSectionId | null>(null);

  useEffect(() => {
    const sections = WEEKEND_NAV_ITEMS
      .map((item) => document.getElementById(item.id))
      .filter((section): section is HTMLElement => section !== null);
    if (sections.length === 0) return;

    /** Met à jour l'entrée active selon la section qui traverse le marqueur de lecture. */
    function updateActiveSection() {
      const marker = window.scrollY + window.innerHeight * 0.35;
      let current: WeekendSectionId | null = null;

      sections.forEach((section) => {
        const sectionTop = section.getBoundingClientRect().top + window.scrollY;
        if (sectionTop <= marker) current = section.id as WeekendSectionId;
      });

      // En bas de page, la dernière section peut rester sous le marqueur.
      const pageBottom = window.innerHeight + window.scrollY;
      const documentBottom = Math.max(
        document.body.scrollHeight,
        document.documentElement.scrollHeight,
      );
      if (pageBottom >= documentBottom - 8) {
        const lastSection = sections[sections.length - 1];
        if (lastSection) current = lastSection.id as WeekendSectionId;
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

  /** Ouvre en douceur une section et conserve son ancre dans l'URL. */
  const navigate = useCallback((id: WeekendSectionId) => {
    const section = document.getElementById(id);
    if (!section) return;
    setActiveId(id);
    section.scrollIntoView({ behavior: "smooth", block: "start" });
    window.history.replaceState(null, "", `#${id}`);
  }, []);

  return { activeId, navigate };
}
