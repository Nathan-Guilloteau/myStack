// ============================================================
// frontend/src/etang/AdminGame.tsx — Administration d'une partie lancée.
//
// Anti-triche : une fois la partie lancée, l'admin ne voit PLUS aucun rôle.
// Il gère uniquement le rythme du week-end : planifier des rounds (début/fin),
// les ouvrir / clôturer manuellement (l'ouverture et la clôture se font aussi
// automatiquement aux horaires prévus), et terminer la partie.
// ============================================================

import { useState } from "react";

import { addRound, closeRound, deleteRound, endGame, openRound, updateGame, updateRound } from "./api";
import type { EtangProfile } from "./profile";
import type { EtangState } from "./types";
import { Countdown, formatDayTime, nowLocalInputValue, toLocalInputValue } from "./ui";
import { useNow } from "./useEtang";

interface Props {
  state: EtangState;
  profile: EtangProfile;
  onChanged: () => void;
  onReset: () => void; // « nouvelle partie » après la fin
}

/** Édition des horaires d'un round (ouvert ou planifié, jamais clôturé). */
function RoundScheduleEditor({
  token,
  round,
  disabled,
  onSave,
}: {
  token: string;
  round: { index: number; startTime: string; endTime: string };
  disabled: boolean;
  onSave: (label: string, fn: () => Promise<unknown>) => Promise<void>;
}) {
  const [start, setStart] = useState(() => toLocalInputValue(round.startTime));
  const [end, setEnd] = useState(() => toLocalInputValue(round.endTime));
  return (
    <div className="mt-2 flex flex-col gap-2 border-t border-[var(--pond-ink)] pt-2 sm:flex-row sm:items-end">
      <label className="flex flex-col gap-1 text-xs font-bold">
        <span>Début</span>
        <input type="datetime-local" className="etang-input" value={start} onChange={(e) => setStart(e.target.value)} />
      </label>
      <label className="flex flex-col gap-1 text-xs font-bold">
        <span>Fin</span>
        <input type="datetime-local" className="etang-input" value={end} onChange={(e) => setEnd(e.target.value)} />
      </label>
      <button
        className="etang-btn etang-btn-ghost"
        style={{ padding: "0.4rem 0.8rem", fontSize: "0.85rem" }}
        disabled={disabled || !start || !end}
        onClick={() =>
          onSave(`edit-${round.index}`, () =>
            updateRound(token, round.index, new Date(start).toISOString(), new Date(end).toISOString()),
          )
        }
      >
        💾 Enregistrer les horaires
      </button>
    </div>
  );
}

export function AdminGame({ state, profile, onChanged, onReset }: Props) {
  const game = state.game!;
  const now = useNow(1000);
  const [start, setStart] = useState(nowLocalInputValue());
  const [durationMin, setDurationMin] = useState(game.config.roundDurationMinutes);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function run(label: string, fn: () => Promise<unknown>) {
    setBusy(label);
    setError(null);
    try {
      await fn();
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action impossible");
    } finally {
      setBusy(null);
    }
  }

  async function addPlannedRound() {
    const startDate = new Date(start);
    const endDate = new Date(startDate.getTime() + durationMin * 60_000);
    await run("add", () => addRound(profile.adminToken!, startDate.toISOString(), endDate.toISOString()));
  }

  const token = profile.adminToken!;

  return (
    <div className="flex flex-col gap-4">
      <div className="etang-card p-5">
        <h1 className="etang-title text-2xl">🛠️ Admin — gestion des rounds</h1>
        <p className="mt-2 text-sm font-semibold" style={{ color: "var(--pond-muted)" }}>
          Partie lancée : <strong>aucun rôle n'est visible ici</strong> (anti-triche). Tu pilotes seulement le rythme.
          Les rounds s'ouvrent et se clôturent automatiquement aux horaires prévus ; tu peux aussi agir manuellement.
        </p>
        <div className="mt-3 flex flex-wrap gap-2 text-sm font-bold">
          <span className="etang-chip">👥 {game.players.length} joueur(s)</span>
          <span className="etang-chip">🔁 Round courant : {game.currentRoundIndex}</span>
          {game.stats && <span className="etang-chip" style={{ background: "var(--gold)", color: "var(--pond-ink)" }}>📊 Stats round {game.stats.round} publiées</span>}
        </div>
      </div>

      <div className="etang-card p-5">
        <h2 className="text-lg font-black">📅 Rounds ({game.rounds.length})</h2>
        <div className="mt-3 flex flex-col gap-3">
          {game.rounds.map((r) => (
            <div key={r.index} className="etang-card-soft p-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-black">Round {r.index}</span>
                {r.status === "open" && <span className="etang-chip" style={{ background: "var(--frog)", color: "var(--pond-ink)" }}>🗳️ ouvert</span>}
                {r.status === "pending" && <span className="etang-chip">⏳ planifié</span>}
                {r.status === "closed" && <span className="etang-chip" style={{ color: "var(--pond-muted)" }}>✅ clôturé</span>}
                {r.status === "open" && (
                  <span className="etang-chip ml-auto">fin dans <Countdown to={r.endTime} /></span>
                )}
              </div>
              <p className="mt-1 text-xs font-semibold" style={{ color: "var(--pond-muted)" }}>
                🕐 {formatDayTime(r.startTime)} → {formatDayTime(r.endTime)} · {r.votesCount}/{game.players.length} votes
              </p>
              {r.result && (
                <p className="mt-1 text-xs font-bold" style={{ color: "var(--pond-muted)" }}>
                  ✅ Résultat calculé et publié aux joueurs (aucun détail affiché ici, anti-triche).
                </p>
              )}
              <div className="mt-2 flex flex-wrap gap-2">
                {r.status === "pending" && (
                  <button className="etang-btn etang-btn-frog" style={{ padding: "0.4rem 0.8rem", fontSize: "0.85rem" }} disabled={!!busy}
                    onClick={() => run(`open-${r.index}`, () => openRound(token, r.index))}>
                    Ouvrir maintenant
                  </button>
                )}
                {r.status === "pending" && (
                  <button className="etang-btn etang-btn-danger" style={{ padding: "0.4rem 0.8rem", fontSize: "0.85rem" }} disabled={!!busy}
                    onClick={() => run(`del-${r.index}`, () => deleteRound(token, r.index))}>
                    🗑️ Supprimer
                  </button>
                )}
                {r.status === "open" && (
                  <button className="etang-btn etang-btn-gold" style={{ padding: "0.4rem 0.8rem", fontSize: "0.85rem" }} disabled={!!busy}
                    onClick={() => run(`close-${r.index}`, () => closeRound(token, r.index))}>
                    Clôturer et calculer
                  </button>
                )}
              </div>
              {r.status !== "closed" && (
                <RoundScheduleEditor
                  key={`${r.index}-${r.startTime}-${r.endTime}`}
                  token={token}
                  round={r}
                  disabled={!!busy}
                  onSave={run}
                />
              )}
            </div>
          ))}
          {game.rounds.length === 0 && <p className="text-sm font-semibold" style={{ color: "var(--pond-muted)" }}>Aucun round pour l'instant.</p>}
        </div>
      </div>

      <div className="etang-card p-5">
        <h2 className="text-lg font-black">➕ Planifier un round</h2>
        <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end">
          <label className="flex flex-col gap-1 text-sm font-bold">
            <span>Début</span>
            <input type="datetime-local" className="etang-input" value={start} onChange={(e) => setStart(e.target.value)} />
          </label>
          <label className="flex flex-col gap-1 text-sm font-bold">
            <span>Durée (min)</span>
            <input type="number" className="etang-input" min={5} value={durationMin} onChange={(e) => setDurationMin(Number(e.target.value))} />
          </label>
          <button className="etang-btn etang-btn-frog" disabled={!!busy || !start} onClick={addPlannedRound}>
            {busy === "add" ? "…" : "Ajouter le round"}
          </button>
        </div>
        <p className="mt-2 text-xs font-semibold" style={{ color: "var(--pond-muted)" }}>
          Astuce : programme les rounds du week-end (ex. 10h–14h, 16h–20h…) ; pas de round la nuit 🌙.
        </p>
      </div>

      <div className="etang-card p-5">
        <h2 className="text-lg font-black">⚖️ Règle de cette partie</h2>
        <p className="mt-1 text-xs font-semibold" style={{ color: "var(--pond-muted)" }}>
          {game.config.kissesAllowed
            ? "Les embrassades sont autorisées : les princesses actives peuvent transformer des grenouilles en princes."
            : "🔒 Embrassades verrouillées : la cour royale est déjà assez nombreuse, plus aucune transformation n'est possible."}
        </p>
        <button
          className={`etang-btn mt-3 ${game.config.kissesAllowed ? "etang-btn-danger" : "etang-btn-frog"}`}
          disabled={!!busy}
          onClick={() => run("kisses", () => updateGame(token, { kissesAllowed: !game.config.kissesAllowed }))}
        >
          {busy === "kisses" ? "…" : game.config.kissesAllowed ? "🔒 Verrouiller les embrassades" : "🔓 Autoriser les embrassades"}
        </button>
      </div>

      {error && <p className="text-sm font-bold text-red-300">{error}</p>}

      <button className="etang-btn etang-btn-danger" disabled={!!busy} onClick={() => run("end", () => endGame(token))}>
        {busy === "end" ? "…" : "🏁 Terminer la partie"}
      </button>

      {game.phase === "ended" && (
        <button className="etang-btn etang-btn-gold" onClick={onReset}>🔁 Nouvelle partie</button>
      )}

      <p className="text-center text-xs font-semibold" style={{ color: "var(--pond-muted)" }}>
        Horodatage serveur : {now.toLocaleTimeString("fr-FR")} · dernier sondage OK
      </p>
    </div>
  );
}
