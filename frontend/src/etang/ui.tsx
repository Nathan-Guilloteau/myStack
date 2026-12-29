// ============================================================
// frontend/src/etang/ui.tsx — Petits composants partagés de l'étang.
// ============================================================

import type { You } from "./types";
import { useNow } from "./useEtang";

export function playerName(players: { id: string; name: string }[], id: string | null): string {
  if (!id) return "?";
  return players.find((p) => p.id === id)?.name ?? "?";
}

export function formatTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" });
}

export function formatDayTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" }) +
    " · " + formatTime(iso);
}

/** Compte à rebours jusqu'à `to` (recalculé chaque seconde). */
export function Countdown({ to }: { to: string }) {
  const now = useNow(1000);
  const diff = Math.max(0, new Date(to).getTime() - now.getTime());
  const h = Math.floor(diff / 3_600_000);
  const m = Math.floor((diff % 3_600_000) / 60_000);
  const s = Math.floor((diff % 60_000) / 1000);
  return (
    <span className="font-black tabular-nums" aria-label="Temps restant">
      {h > 0 ? `${h}h ` : ""}{String(m).padStart(2, "0")}:{String(s).padStart(2, "0")}
    </span>
  );
}

/** Badge du rôle privé du joueur (visible uniquement par lui-même).
 *  Princesse = tirage initial ; prince = grenouille transformée. */
export function RoleBadge({ you }: { you: You }) {
  if (you.role === "princess" && you.status === "active") {
    return you.isInitial ? (
      <span className="etang-chip" style={{ background: "var(--gold)", color: "var(--pond-ink)" }}>👑 Tu es une princesse</span>
    ) : (
      <span className="etang-chip" style={{ background: "var(--princess)", color: "var(--pond-ink)" }}>🤴 Tu es un prince</span>
    );
  }
  if (you.status === "fallen") {
    return <span className="etang-chip" style={{ background: "var(--gold)", color: "var(--pond-ink)" }}>🐸👑 {you.isInitial ? "Princesse déchue" : "Prince déchu"}</span>;
  }
  return <span className="etang-chip" style={{ background: "var(--frog)", color: "var(--pond-ink)" }}>🐸 Tu es une grenouille</span>;
}

/** Convertit un ISO en valeur de champ datetime-local (heure locale). */
export function toLocalInputValue(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function nowLocalInputValue(): string {
  return toLocalInputValue(new Date().toISOString());
}
