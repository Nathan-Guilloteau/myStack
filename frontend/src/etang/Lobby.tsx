// ============================================================
// frontend/src/etang/Lobby.tsx — Salle d'attente avant le lancement.
//
// Liste des inscrits (noms uniquement) + compteur. L'admin voit en plus
// le récapitulatif de la config, le bouton « Lancer la partie » et un
// bouton « Réinitialiser » (recréer la partie avec d'autres paramètres).
// ============================================================

import { useState } from "react";

import { launchGame } from "./api";
import type { EtangProfile } from "./profile";
import type { EtangState } from "./types";

interface Props {
  state: EtangState;
  profile: EtangProfile;
  onReset: () => void; // remonte à l'écran de création admin
  onChanged: () => void; // force un rechargement de l'état
}

export function Lobby({ state, profile, onReset, onChanged }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const game = state.game!;
  const isAdmin = state.isAdmin;
  const c = game.config;

  async function launch() {
    setBusy(true);
    setError(null);
    try {
      await launchGame(profile.adminToken!);
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Lancement impossible");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="etang-card p-6 text-center">
        <div className="text-5xl" aria-hidden="true">🌙</div>
        <h1 className="etang-title mt-2 text-2xl">{game.name}</h1>
        <p className="mt-1 text-sm font-bold" style={{ color: "var(--pond-muted)" }}>La mare s'éveille bientôt…</p>
        <p className="mt-1 text-sm font-semibold" style={{ color: "var(--pond-muted)" }}>
          En attente du lancement par l'admin. {game.players.length}/{c.totalPlayers} joueur(s) inscrit(s).
        </p>
      </div>

      <div className="etang-card p-5">
        <h2 className="text-lg font-black">🪷 Inscrits ({game.players.length})</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {game.players.map((p) => (
            <span key={p.id} className="etang-chip">
              {p.name}{state.you?.id === p.id ? " (toi)" : ""}
            </span>
          ))}
        </div>
      </div>

      <div className="etang-card p-5">
        <h2 className="text-lg font-black">⚙️ Règles de la partie</h2>
        <ul className="mt-2 list-inside list-disc text-sm font-semibold" style={{ color: "var(--pond-muted)" }}>
          <li>{c.princessCount} princesse(s) cachée(s) parmi {c.totalPlayers} joueurs</li>
          <li>Round de {c.roundDurationMinutes} min — assemblée + embrassade · {c.maxRounds} rounds max</li>
          <li>Seuil d'embrassade : {c.kissThreshold} princesses sur la même cible</li>
          <li>Immunité grenouille : {c.immunityRounds} rounds · Probation déchue : {c.probationRounds} rounds</li>
          <li>Stats publiques tous les {c.statsEvery} round(s) · Ex-aequo → Destin de la nature</li>
        </ul>
      </div>

      {isAdmin && (
        <div className="etang-card p-5">
          <h2 className="text-lg font-black">🛠️ Admin</h2>
          {error && <p className="mt-2 text-sm font-bold text-red-300">{error}</p>}
          <div className="mt-3 flex flex-wrap gap-3">
            <button className="etang-btn etang-btn-frog" onClick={launch} disabled={busy || game.players.length < 4}>
              {busy ? "…" : "Lancer la partie 🚀"}
            </button>
            <button className="etang-btn etang-btn-ghost" onClick={onReset} disabled={busy}>
              Réinitialiser
            </button>
          </div>
          {game.players.length < 4 && (
            <p className="mt-2 text-xs font-bold" style={{ color: "var(--gold)" }}>
              Il faut au moins 4 inscrits pour lancer.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
