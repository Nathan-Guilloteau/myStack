// ============================================================
// frontend/src/lib/theme.ts — Gestion du thème clair / sombre.
//
// Principe :
//  - au chargement, index.html pose la classe .dark selon le choix stocké ;
//    la première visite de /weekend utilise le mode clair par défaut ;
//  - ce hook lit l'état actuel du DOM et expose un toggle qui
//    met à jour la classe .dark ET mémorise le choix dans
//    localStorage ("mystack-theme") pour la prochaine visite.
//
// Tailwind est configuré avec darkMode: "class" : toutes les
// variantes dark:xxx s'activent grâce à cette classe .dark.
// ============================================================

import { useCallback, useState } from "react";

export type Theme = "light" | "dark";

// Clé localStorage partagée avec le script inline de index.html
export const THEME_STORAGE_KEY = "mystack-theme";

// Lit le thème réellement appliqué sur <html> (posé avant le rendu
// par le script inline, donc fiable dès le premier appel)
function readCurrentTheme(): Theme {
  return document.documentElement.classList.contains("dark") ? "dark" : "light";
}

// Applique le thème : classe .dark sur <html> + persistance
export function applyTheme(theme: Theme) {
  document.documentElement.classList.toggle("dark", theme === "dark");
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // localStorage indisponible : le thème reste actif pour la session
  }
}

// Hook React : renvoie [themeActuel, bascule]
export function useTheme(): [Theme, () => void] {
  const [theme, setTheme] = useState<Theme>(readCurrentTheme);

  const toggle = useCallback(() => {
    setTheme((current) => {
      const next: Theme = current === "dark" ? "light" : "dark";
      applyTheme(next);
      return next;
    });
  }, []);

  return [theme, toggle];
}
