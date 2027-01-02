// ============================================================
// frontend/src/etang/PlayerHome.tsx — Vue joueur pendant la partie.
//
// - bandeau de rôle PRIVÉ (grenouille / princesse / princesse déchue)
//   + badges d'immunité / probation ;
// - round courant : horaires, compte à rebours, vote (assemblée +
//   embrassade pour les princesses actives) ou récapitulatif du vote ;
// - résultats du round clôturé (anonymes : jamais de rôles révélés,
//   sauf la grenouille désignée par erreur qui est publiquement immunisée) ;
// - stats publiques lorsqu'elles ont été publiées.
// ============================================================

import { useMemo, useState } from "react";

import { submitVote } from "./api";
import { EnqueteView } from "./Enquete";
import { EtangBottomNav } from "./EtangBottomNav";
import { EtangSideNav, type EtangNavItem } from "./EtangSideNav";
import { ReglesView } from "./Regles";
import type { EtangProfile } from "./profile";
import type { EtangState, PublicRound, RoundResult } from "./types";
import { Countdown, RoleBadge, formatDayTime, formatTime, playerName } from "./ui";

type View = "round" | "enquete" | "stats" | "resultats" | "regles";

interface Props {
  state: EtangState;
  profile: EtangProfile;
  onChanged: () => void;
}

export function PlayerHome({ state, profile, onChanged }: Props) {
  const game = state.game!;
  const you = state.you!;
  const round = game.rounds.find((r) => r.index === game.currentRoundIndex) ?? null;

  const hasResults = game.rounds.some((r) => r.result);

  // Vue courante pilotée par le menu : « stats » et « résultats » masquent la
  // carte d'identité et le round, pour ne JAMAIS révéler son rôle en montrant
  // son téléphone (les droits de vote révèlent grenouille ou princesse).
  const [view, setView] = useState<View>("round");
  // Pop-up « Voir mon rôle » : le rôle n'est affiché qu'à la demande, pour ne
  // jamais le révéler en montrant son téléphone par mégarde.
  const [showRole, setShowRole] = useState(false);

  // Menu flottant gauche (desktop) + barre fixe en bas (mobile).
  const navItems: EtangNavItem[] = [
    { id: "round", label: `Round ${game.currentRoundIndex}`, icon: "🗳️" },
    { id: "enquete", label: "Mon enquête", icon: "🕵️" },
    { id: "stats", label: "Stats", icon: "📊", badge: game.stats ? (game.stats.round === 0 ? "départ" : game.stats.round) : undefined },
    { id: "resultats", label: "Résultats", icon: "📜" },
    { id: "regles", label: "Règles", icon: "📖" },
  ];

  // Prochain round de stats (tous les statsEvery rounds).
  const nextStatsRound = (Math.floor(game.currentRoundIndex / game.config.statsEvery) + 1) * game.config.statsEvery;

  return (
    <div className="relative flex flex-col gap-4 pb-24 md:pl-48 md:pb-0">
      {/* --- Menu flottant gauche (desktop) --- */}
      <EtangSideNav items={navItems} activeId={view} onSelect={(id) => setView(id as View)} />

      {/* --- Barre de navigation fixe en bas (mobile) --- */}
      <EtangBottomNav items={navItems} activeId={view} onSelect={(id) => setView(id as View)} />

      {view === "round" && (
        <>
      {/* --- Identité privée --- */}
      <div className="etang-card p-5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className="etang-chip font-black"
            style={{ background: "var(--pond-card-2)", color: "var(--pond-cream)", borderWidth: 2 }}
            onClick={() => setShowRole(true)}
            title="Afficher mon rôle (et mes alliés si camp royal)"
          >
            👁️ Voir mon rôle
          </button>
          {you.immune && (
            <span className="etang-chip" style={{ background: "var(--gold)", color: "var(--pond-ink)" }}>
              🛡️ Immunisée ({you.immuneRoundsLeft} round{you.immuneRoundsLeft > 1 ? "s" : ""})
            </span>
          )}
          {you.status === "fallen" && you.probationRoundsLeft > 0 && (
            <span className="etang-chip" style={{ background: "#ef4444", color: "#fff" }}>
              ⚠️ Probation ({you.probationRoundsLeft} round{you.probationRoundsLeft > 1 ? "s" : ""}) : tes votes sont affichés mais non comptabilisés
            </span>
          )}
          <span className="etang-chip ml-auto" style={{ color: "var(--pond-muted)" }}>
            Connecté en tant que <strong>{you.name}</strong>
          </span>
        </div>
      </div>

      {/* --- Pop-up « Voir mon rôle » (+ alliés si camp royal) --- */}
      {showRole && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          onClick={() => setShowRole(false)}
        >
          <div className="etang-card w-full max-w-sm p-5" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-black">👁️ Mon rôle</h3>
            <div className="mt-3">
              <RoleBadge you={you} />
            </div>
            {you.role === "princess" && you.status === "active" && (
              <p className="mt-2 text-xs font-semibold" style={{ color: "var(--pond-muted)" }}>
                {you.isInitial ? (
                  <>👑 Vote « embrasser » : si tu embrasses, ton vote d'assemblée est affiché mais non comptabilisé.
                  Règle d'équipe : au moins {game.config.kissThreshold} princesses actives doivent embrasser ce round,
                  sinon aucun vote du camp royal ne compte.</>
                ) : (
                  <>🤴 En tant que prince, tu ne peux pas embrasser.</>
                )}
              </p>
            )}
            {you.status === "fallen" && (
              <p className="mt-2 text-xs font-semibold" style={{ color: "var(--pond-muted)" }}>
                Tu es une grenouille… mais au fond, ton cœur de {you.isInitial ? "princesse" : "prince"} espère toujours la victoire du camp royal. 💗
                Tu ne peux plus embrasser.
              </p>
            )}
            {you.role === "princess" && (
              <div className="mt-3">
                <p className="text-sm font-black">🤝 Tes alliés du camp royal :</p>
                {you.allies.length === 0 ? (
                  <p className="mt-1 text-sm font-semibold" style={{ color: "var(--pond-muted)" }}>
                    Aucun allié déclaré pour l'instant.
                  </p>
                ) : (
                  <ul className="mt-2 flex flex-wrap gap-1">
                    {you.allies.map((a) => (
                      <li
                        key={a.id}
                        className="etang-chip font-bold"
                        style={{
                          background: a.isInitial ? "var(--gold)" : "var(--princess)",
                          color: "var(--pond-ink)",
                        }}
                      >
                        {a.isInitial ? "👑" : "🤴"} {a.name}
                        {a.status === "fallen" ? " (déchu·e)" : ""}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
            <button type="button" className="etang-btn etang-btn-frog mt-4 w-full" onClick={() => setShowRole(false)}>
              Fermer
            </button>
          </div>
        </div>
      )}

      {/* --- Round courant --- */}
      {round && <RoundCard round={round} state={state} profile={profile} onChanged={onChanged} />}
        </>
      )}

      {view === "enquete" && (
        <EnqueteView gameId={game.id} selfId={you.id} players={game.players} rounds={game.rounds} />
      )}

      {view === "regles" && <ReglesView config={game.config} />}

      {view === "stats" && (
      <>
      {/* --- Stats publiques (vue discrète : aucun rôle affiché) --- */}
      <div className="etang-card p-5">
        <h2 className="text-lg font-black" style={{ color: "var(--gold)" }}>
          📊 Stats{game.stats ? (game.stats.round === 0 ? " (au lancement)" : ` publiées (round ${game.stats.round})`) : ""}
        </h2>
        <p className="mt-1 text-xs font-bold" style={{ color: "var(--pond-muted)" }}>
          Round en cours : <strong>{game.currentRoundIndex}</strong>
          {game.stats ? <> · dernières stats publiées au round <strong>{game.stats.round}</strong></> : " · stats au lancement non publiées"}
        </p>
        {game.stats ? (
          <div className="mt-3 flex flex-wrap gap-2">
            <span className="etang-chip" style={{ background: "var(--frog)", color: "var(--pond-ink)" }}>🐸 {game.stats.frogs} grenouille(s)</span>
            <span className="etang-chip" style={{ background: "var(--gold)", color: "var(--pond-ink)" }}>👑 {game.stats.princesses} princesse(s)</span>
            <span className="etang-chip" style={{ background: "var(--princess)", color: "var(--pond-ink)" }}>🤴 {game.stats.princes} prince(s)</span>
            <span className="etang-chip" style={{ background: "var(--gold)", color: "var(--pond-ink)" }}>💔 {game.stats.princessesDechues} princesse(s) déchue(s)</span>
            <span className="etang-chip" style={{ background: "var(--gold)", color: "var(--pond-ink)" }}>💔 {game.stats.princesDechues} prince(s) déchu(s)</span>
            <span className="etang-chip">🛡️ {game.stats.immuns} grenouille(s) immunisée(s)</span>
          </div>
        ) : (
          <p className="mt-2 text-sm font-semibold" style={{ color: "var(--pond-muted)" }}>
            Pas encore de stats publiées — elles le seront au round {nextStatsRound} (tous les {game.config.statsEvery} round(s)).
          </p>
        )}
        <p className="mt-3 text-xs font-semibold" style={{ color: "var(--pond-muted)" }}>
          🔒 Vue discrète : ton rôle et tes droits de vote ne sont pas affichés ici.
        </p>
      </div>
      </>
      )}

      {view === "resultats" && (
        <div className="etang-card p-5">
          <h2 className="text-lg font-black">📜 Résultats des assemblées</h2>
          {!hasResults ? (
            <p className="mt-2 text-sm font-semibold" style={{ color: "var(--pond-muted)" }}>
              Pas encore de résultats — ils apparaîtront ici après la clôture du round 1.
            </p>
          ) : (
            <div className="mt-3 flex flex-col gap-3">
              {[...game.rounds.filter((r) => r.result)].sort((a, b) => b.index - a.index).map((r) => (
                <ResultView key={r.index} round={r} players={game.players} />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ------------------------------------------------------------
// Carte du round courant (vote ou attente)
// ------------------------------------------------------------

function RoundCard({ round, state, profile, onChanged }: { round: PublicRound; state: EtangState; profile: EtangProfile; onChanged: () => void }) {
  const game = state.game!;
  const you = state.you!;

  return (
    <div className="etang-card p-5">
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="etang-title text-xl">Round {round.index}</h2>
        {round.status === "open" && <span className="etang-chip" style={{ background: "var(--frog)", color: "var(--pond-ink)" }}>🗳️ Vote ouvert</span>}
        {round.status === "pending" && <span className="etang-chip">⏳ À venir</span>}
        {round.status === "closed" && <span className="etang-chip" style={{ color: "var(--pond-muted)" }}>✅ Clôturé</span>}
        {round.status === "open" && (
          <span className="etang-chip ml-auto" style={{ background: "var(--pond-card-2)" }}>
            fin dans <Countdown to={round.endTime} />
          </span>
        )}
      </div>
      <p className="mt-1 text-xs font-semibold" style={{ color: "var(--pond-muted)" }}>
        🕐 {formatDayTime(round.startTime)} → {formatTime(round.endTime)} · {round.votesCount}/{game.players.length} vote(s)
      </p>

      {round.status === "open" && !you.hasVoted && (
        <VotePanel round={round} state={state} profile={profile} onChanged={onChanged} />
      )}
      {round.status === "open" && you.hasVoted && (
        <div className="etang-card-soft mt-4 p-4">
          <p className="font-black">✅ Ton vote est enregistré pour le round {round.index}.</p>
          {you.vote && (
            <p className="mt-1 text-sm font-semibold" style={{ color: "var(--pond-muted)" }}>
              Assemblée : <strong>{playerName(game.players, you.vote.assemblyTargetId)}</strong>
              {you.vote.kissTargetId && (
                <> · 💋 Embrassade : <strong>{playerName(game.players, you.vote.kissTargetId)}</strong> (vote d'assemblée affiché, non comptabilisé)</>
              )}
            </p>
          )}
          <p className="mt-1 text-xs" style={{ color: "var(--pond-muted)" }}>Tu peux revoter ci-dessous tant que le round est ouvert.</p>
          <VotePanel round={round} state={state} profile={profile} onChanged={onChanged} />
        </div>
      )}
      {round.status === "pending" && (
        <p className="mt-3 text-sm font-semibold" style={{ color: "var(--pond-muted)" }}>
          Ce round s'ouvrira automatiquement à {formatTime(round.startTime)} (ou manuellement par l'admin).
        </p>
      )}
      {round.status === "closed" && round.result && (
        <div className="mt-3"><ResultView round={round} players={game.players} /></div>
      )}
    </div>
  );
}

// ------------------------------------------------------------
// Panneau de vote
// ------------------------------------------------------------

function VotePanel({ round, state, profile, onChanged }: { round: PublicRound; state: EtangState; profile: EtangProfile; onChanged: () => void }) {
  const game = state.game!;
  const you = state.you!;
  // Seules les princesses du lancement peuvent embrasser (pas les princes),
  // et seulement si les embrassades ne sont pas verrouillées pour cette partie.
  const canKiss = game.config.kissesAllowed && you.role === "princess" && you.status === "active" && you.isInitial;

  const [assemblyTarget, setAssemblyTarget] = useState<string | null>(you.vote?.assemblyTargetId ?? null);
  const [wantKiss, setWantKiss] = useState<boolean>(!!you.vote?.kissTargetId);
  const [kissTarget, setKissTarget] = useState<string | null>(you.vote?.kissTargetId ?? null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Assemblée : tout le monde peut être visé (même les immunisés, sans effet) sauf soi-même.
  const assemblyOptions = useMemo(
    () => game.players.filter((p) => p.id !== you.id),
    [game.players, you.id]
  );
  // Côté serveur, une princesse ne voit que les non-princesses dans la liste d'embrassade.
  const kissOptions = useMemo(
    () => game.players.filter((p) => you.kissableIds.includes(p.id)),
    [game.players, you.kissableIds]
  );

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!assemblyTarget) return;
    setBusy(true);
    setError(null);
    try {
      await submitVote(profile.playerId, assemblyTarget, canKiss && wantKiss ? kissTarget : null);
      onChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Vote impossible");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="mt-4 flex flex-col gap-4">
      <div>
        <h3 className="text-sm font-black uppercase tracking-wide" style={{ color: "var(--frog)" }}>
          🗳️ Assemblée — qui est une princesse ?
        </h3>
        <p className="mb-2 mt-0.5 text-xs font-semibold" style={{ color: "var(--pond-muted)" }}>
          Vote à la majorité. Ex-aequo → le Destin de la nature tranche. Voter contre un immunisé est autorisé mais sans effet ; un immunisé ne peut pas être embrassé.
        </p>
        <div className="flex flex-col gap-2">
          {assemblyOptions.map((p) => (
            <button
              type="button"
              key={p.id}
              className="etang-option"
              data-selected={assemblyTarget === p.id}
              onClick={() => setAssemblyTarget(p.id)}
            >
              <span aria-hidden="true">{assemblyTarget === p.id ? "🗳️" : "⬜"}</span>
              <span>{p.name}{p.id === you.id ? " (toi)" : ""}</span>
            </button>
          ))}
        </div>
      </div>

      {!game.config.kissesAllowed && you.role === "princess" && (
        <p className="text-xs font-semibold" style={{ color: "var(--pond-muted)" }}>
          🔒 Dans cette partie, les embrassades sont verrouillées : la cour royale est déjà assez nombreuse.
        </p>
      )}
      {canKiss && (
        <div>
          <h3 className="text-sm font-black uppercase tracking-wide" style={{ color: "var(--princess)" }}>
            💋 Embrasser une grenouille (princesses uniquement)
          </h3>
          <label className="mt-1 flex items-center gap-2 text-sm font-bold">
            <input type="checkbox" checked={wantKiss} onChange={(e) => setWantKiss(e.target.checked)} className="h-5 w-5 accent-pink-400" />
            Je vote « embrasser » ce round (mon vote d'assemblée sera affiché mais non comptabilisé)
          </label>
          {wantKiss && (
            <div className="mb-2 mt-2 flex flex-col gap-2">
              {kissOptions.map((p) => (
                <button
                  type="button"
                  key={p.id}
                  className="etang-option etang-option-kiss"
                  data-selected={kissTarget === p.id}
                  onClick={() => setKissTarget(p.id)}
                >
                  <span aria-hidden="true">{kissTarget === p.id ? "💋" : "⬜"}</span>
                  <span>{p.name}</span>
                </button>
              ))}
              <p className="text-xs font-semibold" style={{ color: "var(--pond-muted)" }}>
                {game.config.kissThreshold} princesses sur la même cible → il devient prince.
                Seules les grenouilles non immunisées apparaissent dans cette liste (jamais princesse, prince ou déchue).
              </p>
            </div>
          )}
        </div>
      )}

      {error && <p className="text-sm font-bold text-red-300">{error}</p>}
      <button
        type="submit"
        className="etang-btn etang-btn-frog"
        disabled={busy || !assemblyTarget || (canKiss && wantKiss && !kissTarget)}
      >
        {busy ? "…" : "Valider mes votes ✅"}
      </button>
    </form>
  );
}

// ------------------------------------------------------------
// Résultat d'un round (public, anonyme côté rôles)
// ------------------------------------------------------------

// Palette de couleurs : une couleur différente par nom visé.
const TARGET_PALETTE = ["#f87171", "#fbbf24", "#a78bfa", "#60a5fa", "#34d399", "#f472b6", "#fb923c", "#22d3ee", "#e879f9", "#a3e635"];
function colorForPlayer(id: string | null): string | undefined {
  if (!id) return undefined;
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
  return TARGET_PALETTE[h % TARGET_PALETTE.length];
}

function ResultView({ round, players }: { round: PublicRound; players: { id: string; name: string }[] }) {
  const r = round.result as RoundResult;
  return (
    <div className="etang-card-soft p-4">
      <h3 className="font-black">Round {r.roundIndex} — résultats</h3>
      {r.revealedPrinceId && (
        <p className="mt-2 text-sm font-black" style={{ color: "#f472b6" }}>
          🤴 {playerName(players, r.revealedPrinceId)} a été révélé comme prince déchu !
        </p>
      )}
      <ul className="mt-2 flex flex-col gap-1 text-sm font-semibold">
        {r.votes.length === 0 && <li>Aucun vote ce round.</li>}
        {r.votes.map((v) => (
          <li key={v.voterId}>
            🗳️ <strong style={{ color: colorForPlayer(v.voterId) }}>{playerName(players, v.voterId)}</strong> a voté contre{" "}
            <strong style={{ color: colorForPlayer(v.targetId) }}>{playerName(players, v.targetId)}</strong>.
          </li>
        ))}
      </ul>
    </div>
  );
}
