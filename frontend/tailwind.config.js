import tailwindcssAnimate from "tailwindcss-animate";

// ============================================================
// frontend/tailwind.config.js — Configuration Tailwind.
//
// darkMode: "class" → le thème sombre s'active via la classe
// .dark sur <html> (posée par le petit script dans index.html
// puis maintenue par le hook useTheme, voir src/lib/theme.ts).
//
// Les couleurs sémantiques pointent vers les variables CSS de
// src/index.css au format "R G B / <alpha-value>" : on peut
// donc utiliser la transparence (ex: bg-primary/90, ring-primary/20)
// exactement comme dans les maquettes Stitch.
// ============================================================

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    container: { center: true, padding: "2rem", screens: { "2xl": "1400px" } },
    extend: {
      colors: {
        // --- Couleurs shadcn existantes (rebindées sur la palette Stitch) ---
        border: "rgb(var(--outline-variant) / <alpha-value>)",
        input: "rgb(var(--outline) / <alpha-value>)",
        ring: "rgb(var(--primary) / <alpha-value>)",
        background: "rgb(var(--surface) / <alpha-value>)",       // canvas de la page
        foreground: "rgb(var(--on-surface) / <alpha-value>)",     // texte principal
        primary: { DEFAULT: "rgb(var(--primary) / <alpha-value>)", foreground: "rgb(var(--on-primary) / <alpha-value>)" },
        secondary: { DEFAULT: "rgb(var(--secondary-container) / <alpha-value>)", foreground: "rgb(var(--on-secondary-container) / <alpha-value>)" },
        destructive: { DEFAULT: "rgb(var(--error) / <alpha-value>)", foreground: "rgb(var(--on-error) / <alpha-value>)" },
        muted: { DEFAULT: "rgb(var(--surface-container) / <alpha-value>)", foreground: "rgb(var(--on-surface-variant) / <alpha-value>)" },
        accent: { DEFAULT: "rgb(var(--surface-high) / <alpha-value>)", foreground: "rgb(var(--on-surface) / <alpha-value>)" },
        card: { DEFAULT: "rgb(var(--surface-lowest) / <alpha-value>)", foreground: "rgb(var(--on-surface) / <alpha-value>)" },
        // --- Nouvelles couleurs sémantiques de la maquette ---
        "primary-container": "rgb(var(--primary-container) / <alpha-value>)",
        "on-primary-container": "rgb(var(--on-primary-container) / <alpha-value>)",
        "surface-low": "rgb(var(--surface-low) / <alpha-value>)",
        "surface-lowest": "rgb(var(--surface-lowest) / <alpha-value>)",
        "surface-container": "rgb(var(--surface-container) / <alpha-value>)",
        "surface-high": "rgb(var(--surface-high) / <alpha-value>)",
        "on-surface-variant": "rgb(var(--on-surface-variant) / <alpha-value>)",
        outline: "rgb(var(--outline) / <alpha-value>)",
        "outline-variant": "rgb(var(--outline-variant) / <alpha-value>)",
        scrim: "rgb(var(--scrim) / <alpha-value>)",
        "error-container": "rgb(var(--error-container) / <alpha-value>)",
        "on-error-container": "rgb(var(--on-error-container) / <alpha-value>)",
        success: { DEFAULT: "rgb(var(--success) / <alpha-value>)", foreground: "rgb(var(--on-success) / <alpha-value>)" },
        "success-container": "rgb(var(--success-container) / <alpha-value>)",
        "on-success-container": "rgb(var(--on-success-container) / <alpha-value>)",
        // Accents par profil (maquettes login : Nathan = azure/cyan, Mélanie = coral/pink)
        "accent-nathan": "rgb(var(--accent-nathan) / <alpha-value>)",
        "accent-nathan-soft": "rgb(var(--accent-nathan-soft) / <alpha-value>)",
        "accent-melanie": "rgb(var(--accent-melanie) / <alpha-value>)",
        "accent-melanie-soft": "rgb(var(--accent-melanie-soft) / <alpha-value>)",
        // Bouton d'action principal « Add » (maquettes items v2)
        action: {
          DEFAULT: "rgb(var(--action) / <alpha-value>)",
          foreground: "rgb(var(--on-action) / <alpha-value>)",
          hover: "rgb(var(--action-hover) / <alpha-value>)",
        },
        // Pilules de catégorie (une paire fond/texte par catégorie)
        "badge-teal": "rgb(var(--badge-teal) / <alpha-value>)",
        "on-badge-teal": "rgb(var(--on-badge-teal) / <alpha-value>)",
        "badge-amber": "rgb(var(--badge-amber) / <alpha-value>)",
        "on-badge-amber": "rgb(var(--on-badge-amber) / <alpha-value>)",
        "badge-purple": "rgb(var(--badge-purple) / <alpha-value>)",
        "on-badge-purple": "rgb(var(--on-badge-purple) / <alpha-value>)",
        "badge-emerald": "rgb(var(--badge-emerald) / <alpha-value>)",
        "on-badge-emerald": "rgb(var(--on-badge-emerald) / <alpha-value>)",
        "badge-rose": "rgb(var(--badge-rose) / <alpha-value>)",
        "on-badge-rose": "rgb(var(--on-badge-rose) / <alpha-value>)",
      },
      borderRadius: {
        lg: "var(--radius)",        // 12px : cartes, modales (maquette)
        md: "calc(var(--radius) - 2px)", // 10px : boutons, champs
        sm: "calc(var(--radius) - 4px)", // 8px
      },
      keyframes: {
        "accordion-down": { from: { height: "0" }, to: { height: "var(--radix-accordion-content-height)" } },
        "accordion-up": { from: { height: "var(--radix-accordion-content-height)" }, to: { height: "0" } },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
      },
    },
  },
  plugins: [tailwindcssAnimate],
};
