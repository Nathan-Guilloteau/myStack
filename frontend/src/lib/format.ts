// ============================================================
// frontend/src/lib/format.ts — Petits helpers de formatage.
// ============================================================

// Formate une date ISO (reçue du backend) comme dans la maquette
// Stitch : "Dec 14, 2026" (mois abrégé anglais, chiffres tabulaires
// alignés verticalement grâce à la classe CSS tabular-nums).
export function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}
