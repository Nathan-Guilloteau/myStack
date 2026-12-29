// ============================================================
// frontend/src/etang/EndScreen.tsx — Fin de partie + vainqueur.
// ============================================================

import type { EtangState } from "./types";

interface Props {
  state: EtangState;
  isAdmin: boolean;
  onReset: () => void;
}

export function EndScreen({ state, isAdmin, onReset }: Props) {
  const game = state.game!;
  const frogsWon = game.winner === "frogs";
  return (
    <div className="etang-card p-6 text-center sm:p-8">
      <div className="text-6xl" aria-hidden="true">{frogsWon ? "🐸" : "👑"}</div>
      <h1 className="etang-title mt-3 text-3xl sm:text-4xl">
        {frogsWon ? "Les grenouilles gagnent !" : "Les princesses et les princes gagnent !"}
      </h1>
      <p className="mt-2 text-sm font-semibold" style={{ color: "var(--pond-muted)" }}>
        {frogsWon
          ? `Les ${game.config.princessCount} princesses sont toutes débusquées : la mare est sauvée, aucun vaccin ne sera livré. 🌿`
          : "Au moins une princesse n'a pas été débusquée : le vaccin arrive dans 3 jours et transformera toutes les grenouilles… 💉"}
      </p>
      {game.stats && (
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <span className="etang-chip" style={{ background: "var(--frog)", color: "var(--pond-ink)" }}>🐸 {game.stats.frogs} grenouille(s)</span>
          <span className="etang-chip" style={{ background: "var(--gold)", color: "var(--pond-ink)" }}>👑 {game.stats.princesses} princesse(s)</span>
          <span className="etang-chip" style={{ background: "var(--princess)", color: "var(--pond-ink)" }}>🤴 {game.stats.princes} prince(s)</span>
          <span className="etang-chip" style={{ background: "var(--gold)", color: "var(--pond-ink)" }}>💔 {game.stats.princessesDechues} princesse(s) déchue(s)</span>
          <span className="etang-chip" style={{ background: "var(--gold)", color: "var(--pond-ink)" }}>💔 {game.stats.princesDechues} prince(s) déchu(s)</span>
          <span className="etang-chip">🛡️ {game.stats.immuns} grenouille(s) immunisée(s)</span>
        </div>
      )}
      <p className="mt-4 text-xs font-semibold" style={{ color: "var(--pond-muted)" }}>
        {game.rounds.length} round(s) joué(s) · stats du round {game.stats?.round ?? "—"}
      </p>
      <p className="mt-2 text-sm font-bold" style={{ color: "var(--gold)" }}>
        {game.endReason === "princessesDechues" && "Fin déclenchée : toutes les princesses du lancement sont déchues. 🐸"}
        {game.endReason === "maxRounds" && `Fin déclenchée : le nombre maximum de rounds (${game.config.maxRounds}) est atteint. 👑🤴`}
        {game.endReason === "admin" && "Fin déclenchée manuellement par l'admin. 🛠️"}
      </p>
      {isAdmin && (
        <button className="etang-btn etang-btn-gold mt-5" onClick={onReset}>🔁 Nouvelle partie</button>
      )}
    </div>
  );
}
