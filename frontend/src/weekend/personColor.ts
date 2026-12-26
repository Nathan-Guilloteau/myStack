// ============================================================
// frontend/src/weekend/personColor.ts — Couleurs uniques des participants.
//
// Chaque nom normalisé reçoit un index de couleur séquentiel dans une table
// persistée. Le premier participant libre prend le premier index inutilisé ;
// les attributions historiques sont conservées pour rester stables après un
// rechargement. Au-delà des 8 couleurs de base, des variantes HSL sont
// générées pour continuer à attribuer des couleurs distinctes.
// ============================================================

export interface ParticipantColor {
  /** Nom lisible de la couleur, utile pour la maintenance. */
  label: string;
  /** Classes Tailwind pour les 8 couleurs de base. */
  classes?: string;
  /** Variables CSS pour les variantes générées au-delà de la palette de base. */
  variables?: Record<string, string>;
}

/** Table persistée : nom normalisé → index de couleur. */
export type ParticipantColorMap = Record<string, number>;

export const PARTICIPANT_COLORS_STORAGE_KEY = "mystack-participant-colors-v1";

/**
 * Palette de base sobre et lisible. Les classes sont en dur pour que Tailwind
 * les détecte et génère bien les styles, y compris les variantes `dark:`.
 */
export const PARTICIPANT_PALETTE: readonly ParticipantColor[] = [
  {
    label: "Jaune",
    classes: "border-yellow-200 bg-yellow-100 text-yellow-900 dark:border-yellow-700 dark:bg-yellow-900 dark:text-yellow-100",
  },
  {
    label: "Bleu",
    classes: "border-sky-200 bg-sky-100 text-sky-900 dark:border-sky-700 dark:bg-sky-900 dark:text-sky-100",
  },
  {
    label: "Vert",
    classes: "border-emerald-200 bg-emerald-100 text-emerald-900 dark:border-emerald-700 dark:bg-emerald-900 dark:text-emerald-100",
  },
  {
    label: "Rose",
    classes: "border-pink-200 bg-pink-100 text-pink-900 dark:border-pink-700 dark:bg-pink-900 dark:text-pink-100",
  },
  {
    label: "Violet",
    classes: "border-violet-200 bg-violet-100 text-violet-900 dark:border-violet-700 dark:bg-violet-900 dark:text-violet-100",
  },
  {
    label: "Orange",
    classes: "border-orange-200 bg-orange-100 text-orange-900 dark:border-orange-700 dark:bg-orange-900 dark:text-orange-100",
  },
  {
    label: "Cyan",
    classes: "border-cyan-200 bg-cyan-100 text-cyan-900 dark:border-cyan-700 dark:bg-cyan-900 dark:text-cyan-100",
  },
  {
    label: "Rouge corail",
    classes: "border-rose-200 bg-rose-100 text-rose-900 dark:border-rose-700 dark:bg-rose-900 dark:text-rose-100",
  },
];

/** Nettoie les espaces sans changer la casse affichée du nom. */
export function cleanParticipantName(name: string): string {
  return name.trim().replace(/\s+/g, " ");
}

/** Normalise le nom pour la table des couleurs : espaces, Unicode et casse. */
export function normalizeParticipantName(name: string): string {
  return cleanParticipantName(name).normalize("NFC").toLocaleLowerCase("fr");
}

/**
 * Génère une variante au-delà des 8 couleurs de base.
 * Les variables CSS permettent au badge de garder un bon contraste en clair
 * et en sombre, y compris lorsque le groupe dépasse la palette de base.
 */
function generateParticipantColor(index: number): ParticipantColor {
  const hue = Math.round(((index * 137.508 + 45) % 360) * 100) / 100;
  const variant = Math.floor(index / PARTICIPANT_PALETTE.length) % 4;
  const lightBackground = `hsl(${hue} 75% ${88 - variant * 4}%)`;
  const lightText = `hsl(${hue} 65% 25%)`;
  const lightBorder = `hsl(${hue} 60% 70%)`;
  const darkBackground = `hsl(${hue} 45% ${22 + variant * 3}%)`;
  const darkText = `hsl(${hue} 80% 90%)`;
  const darkBorder = `hsl(${hue} 45% 40%)`;

  return {
    label: `Variante ${index + 1}`,
    variables: {
      "--participant-bg": lightBackground,
      "--participant-text": lightText,
      "--participant-border": lightBorder,
      "--participant-dark-bg": darkBackground,
      "--participant-dark-text": darkText,
      "--participant-dark-border": darkBorder,
    },
  };
}

/** Retourne la couleur associée à un index, y compris les variantes générées. */
export function getParticipantColorByIndex(index: number): ParticipantColor | null {
  if (!Number.isInteger(index) || index < 0) return null;
  if (index < PARTICIPANT_PALETTE.length) {
    return PARTICIPANT_PALETTE[index] ?? null;
  }
  return generateParticipantColor(index);
}

/** Retourne la couleur attribuée à un nom dans la table persistée. */
export function getParticipantColor(
  name: string,
  assignments: ParticipantColorMap,
): ParticipantColor | null {
  const normalizedName = normalizeParticipantName(name);
  if (!normalizedName) return null;
  const colorIndex = assignments[normalizedName];
  return typeof colorIndex === "number" ? getParticipantColorByIndex(colorIndex) : null;
}

/** Compare deux tables sans dépendre de l'ordre de leurs clés. */
export function areParticipantColorMapsEqual(a: ParticipantColorMap, b: ParticipantColorMap): boolean {
  const aKeys = Object.keys(a);
  const bKeys = Object.keys(b);
  return aKeys.length === bKeys.length && aKeys.every((key) => a[key] === b[key]);
}

/**
 * Réconcilie les participants dérivation avec la table persistée.
 * Les couleurs déjà attribuées sont conservées, même si une personne a temporairement
 * quitté toutes les inscriptions. Les nouveaux noms prennent le premier index libre.
 */
export function reconcileParticipantColors(
  participants: readonly string[],
  previous: ParticipantColorMap,
): ParticipantColorMap {
  const next: ParticipantColorMap = {};
  const usedIndexes = new Set<number>();

  // Nettoie les entrées invalides ou en double tout en conservant l'historique.
  for (const [rawName, colorIndex] of Object.entries(previous)) {
    const key = normalizeParticipantName(rawName);
    if (!key || !Number.isInteger(colorIndex) || colorIndex < 0 || usedIndexes.has(colorIndex)) continue;
    next[key] = colorIndex;
    usedIndexes.add(colorIndex);
  }

  // Attribue séquentiellement les participants qui n'ont pas encore de couleur.
  for (const participant of participants) {
    const key = normalizeParticipantName(participant);
    if (!key || next[key] !== undefined) continue;
    let colorIndex = 0;
    while (usedIndexes.has(colorIndex)) colorIndex += 1;
    next[key] = colorIndex;
    usedIndexes.add(colorIndex);
  }

  return areParticipantColorMapsEqual(next, previous) ? previous : next;
}

/** Lit la table de couleurs locale sans faire planter la page si elle est invalide. */
export function loadParticipantColorAssignments(): ParticipantColorMap {
  try {
    const raw = localStorage.getItem(PARTICIPANT_COLORS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as ParticipantColorMap;
    }
  } catch {
    // Le stockage peut être indisponible en navigation privée.
  }
  return {};
}

/** Persiste la table ; l'application reste utilisable si localStorage échoue. */
export function saveParticipantColorAssignments(assignments: ParticipantColorMap): void {
  try {
    localStorage.setItem(PARTICIPANT_COLORS_STORAGE_KEY, JSON.stringify(assignments));
  } catch {
    // L'attribution reste présente dans l'état React pour la session en cours.
  }
}
