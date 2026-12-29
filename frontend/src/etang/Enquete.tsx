// ============================================================
// frontend/src/etang/Enquete.tsx — « Mon enquête » : carnet privé du joueur.
//
// Liste des joueurs (un bouton par personne) : au clic, une petite pop-up
// s'ouvre pour renseigner l'hypothèse (inconnu / grenouille / princesse /
// déchue, cycling) et la note texte. Aucun champ n'est visible hors pop-up.
// Tout est stocké UNIQUEMENT en localStorage (clé par partie + joueur) :
// jamais envoyé au serveur, jamais visible des autres joueurs.
// ============================================================

import { useEffect, useState } from "react";

import type { PublicPlayer, PublicRound } from "./types";

export type Guess =
  | "unknown"
  | "frog"
  | "frogImmune"
  | "princess"
  | "princessFallen"
  | "prince"
  | "princeFallen";

export interface EnqueteEntry {
  guess: Guess;
  note: string;
  /** case « Je doute » : affiche ❓ à côté du logo du type choisi */
  doubt?: boolean;
  /** true si le serveur a révélé publiquement ce joueur comme prince déchu. */
  revealedPrince?: boolean;
}

export type EnqueteMap = Record<string, EnqueteEntry>;

const GUESS_ORDER: Guess[] = [
  "unknown",
  "frog",
  "frogImmune",
  "princess",
  "princessFallen",
  "prince",
  "princeFallen",
];
const GUESS_ICON: Record<Guess, string> = {
  unknown: "❓",
  frog: "🐸",
  frogImmune: "🐸🛡️",
  princess: "👑",
  princessFallen: "👑💔",
  prince: "🤴",
  princeFallen: "🤴💔",
};
const GUESS_LABEL: Record<Guess, string> = {
  unknown: "Inconnu",
  frog: "Grenouille",
  frogImmune: "Grenouille immunisée",
  princess: "Princesse",
  princessFallen: "Princesse déchue",
  prince: "Prince",
  princeFallen: "Prince déchu",
};

function storageKey(gameId: string, playerId: string): string {
  return `etang.enquete.v1.${gameId}.${playerId}`;
}

function loadEnquete(gameId: string, playerId: string): EnqueteMap {
  try {
    const raw = localStorage.getItem(storageKey(gameId, playerId));
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<
      string,
      { guess?: string; note?: string; doubt?: boolean; revealedPrince?: boolean }
    >;
    if (!parsed || typeof parsed !== "object") return {};
    // Normalise les anciennes valeurs de guess vers le nouveau vocabulaire.
    for (const key of Object.keys(parsed)) {
      const entry = parsed[key];
      if (!entry || typeof entry !== "object") continue;
      if (entry.guess === "immune") entry.guess = "frogImmune";
      if (entry.guess === "fallen") entry.guess = "princessFallen";
      if (typeof entry.guess !== "string" || !GUESS_ORDER.includes(entry.guess as Guess)) entry.guess = "unknown";
    }
    return parsed as unknown as EnqueteMap;
  } catch {
    return {};
  }
}

function saveEnquete(gameId: string, playerId: string, map: EnqueteMap): void {
  try {
    localStorage.setItem(storageKey(gameId, playerId), JSON.stringify(map));
  } catch {
    // localStorage indisponible : le carnet ne vit que dans l'onglet
  }
}

interface Props {
  gameId: string;
  selfId: string;
  players: PublicPlayer[];
  rounds: PublicRound[];
}

export function EnqueteView({ gameId, selfId, players, rounds }: Props) {
  const [map, setMap] = useState<EnqueteMap>(() => loadEnquete(gameId, selfId));
  const [openId, setOpenId] = useState<string | null>(null);

  useEffect(() => {
    saveEnquete(gameId, selfId, map);
  }, [map, gameId, selfId]);

  // Seule mise à jour automatique autorisée dans le carnet : les identités de
  // princes déchus révélées publiquement par le serveur dans les résultats.
  useEffect(() => {
    const revealed = rounds.map((r) => r.result?.revealedPrinceId).filter((id): id is string => !!id);
    if (revealed.length === 0) return;
    setMap((m) => {
      let changed = false;
      const next = { ...m };
      for (const id of revealed) {
        if (!next[id]?.revealedPrince) {
          next[id] = { guess: next[id]?.guess ?? "princeFallen", note: next[id]?.note ?? "", revealedPrince: true };
          changed = true;
        }
      }
      return changed ? next : m;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(rounds.map((r) => r.result?.revealedPrinceId ?? null))]);

  function update(targetId: string, patch: Partial<EnqueteEntry>): void {
    setMap((m) => {
      const prev = m[targetId];
      return { ...m, [targetId]: { guess: prev?.guess ?? "unknown", note: prev?.note ?? "", ...patch } };
    });
  }

  const others = players.filter((p) => p.id !== selfId);
  const openPlayer = others.find((p) => p.id === openId) ?? null;
  const openEntry = openId ? map[openId] : undefined;

  return (
    <div className="etang-card p-5">
      <h2 className="text-lg font-black">🕵️ Mon enquête</h2>
      <p className="mt-1 text-xs font-semibold" style={{ color: "var(--pond-muted)" }}>
        🔒 Carnet privé (stocké uniquement sur ton appareil). Clique sur un joueur pour renseigner ton hypothèse et ta note.
      </p>

      <div className="mt-3 flex flex-col gap-2">
        {others.map((p) => {
          const entry = map[p.id];
          const guess: Guess = entry?.guess ?? "unknown";
          return (
            <button
              key={p.id}
              type="button"
              className="etang-option"
              onClick={() => setOpenId(p.id)}
              aria-haspopup="dialog"
            >
              <span aria-hidden="true" className="text-lg">
                {GUESS_ICON[guess]}{entry?.doubt ? "❓" : ""}
              </span>
              <span className="font-extrabold">{p.name}</span>
              {entry?.revealedPrince && (
                <span className="etang-chip" style={{ background: "var(--princess)", color: "var(--pond-ink)" }}>
                  🤴 prince déchu (révélé)
                </span>
              )}
              <span aria-hidden="true" className="ml-auto" style={{ color: "var(--pond-muted)" }}>›</span>
            </button>
          );
        })}
      </div>

      {openPlayer && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: "rgb(4 35 28 / 0.75)" }}
          onClick={() => setOpenId(null)}
          role="presentation"
        >
          <div
            className="etang-card w-full max-w-sm p-5"
            role="dialog"
            aria-modal="true"
            aria-label={`Enquête sur ${openPlayer.name}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-lg font-black">{openPlayer.name}</h3>
              {openEntry?.revealedPrince && (
                <span className="etang-chip" style={{ background: "var(--princess)", color: "var(--pond-ink)" }}>
                  🤴 prince déchu (révélé publiquement)
                </span>
              )}
              <button type="button" className="etang-chip ml-auto hover:brightness-110" onClick={() => setOpenId(null)}>
                ✕
              </button>
            </div>

            <div className="mt-4 flex items-center gap-2">
              <span className="text-sm font-bold" style={{ color: "var(--pond-muted)" }}>Hypothèse :</span>
              <button
                type="button"
                className="etang-btn etang-btn-frog"
                style={{ padding: "0.4rem 0.8rem", fontSize: "0.85rem" }}
                onClick={() => {
                  const current: Guess = openEntry?.guess ?? "unknown";
                  update(openPlayer.id, { guess: GUESS_ORDER[(GUESS_ORDER.indexOf(current) + 1) % GUESS_ORDER.length] });
                }}
              >
                {GUESS_ICON[openEntry?.guess ?? "unknown"]}{openEntry?.doubt ? "❓" : ""} {GUESS_LABEL[openEntry?.guess ?? "unknown"]}
              </button>
            </div>

            <label className="mt-3 flex items-center gap-2 text-sm font-bold">
              <input
                type="checkbox"
                className="h-5 w-5 accent-yellow-300"
                checked={openEntry?.doubt ?? false}
                onChange={(e) => update(openPlayer.id, { doubt: e.target.checked })}
              />
              ❓ Je doute
            </label>

            <label className="mt-4 flex flex-col gap-1 text-sm font-bold">
              <span style={{ color: "var(--pond-muted)" }}>Note perso :</span>
              <textarea
                className="etang-input text-sm leading-relaxed"
                style={{ resize: "vertical", minHeight: "9rem" }}
                placeholder="ex. a voté contre Lucas alors que…"
                value={openEntry?.note ?? ""}
                maxLength={500}
                autoFocus
                onChange={(e) => update(openPlayer.id, { note: e.target.value })}
              />
            </label>

            <button type="button" className="etang-btn etang-btn-ghost mt-4 w-full" onClick={() => setOpenId(null)}>
              Fermer
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
