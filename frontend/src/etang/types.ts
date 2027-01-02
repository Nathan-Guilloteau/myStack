// ============================================================
// frontend/src/etang/types.ts — Types du jeu « L'étang des princesses »,
// miroir des réponses de l'API /api/etang (voir src/routes/etang.ts).
// ============================================================

export interface EtangConfig {
  totalPlayers: number;
  princessCount: number;
  kissThreshold: number;
  immunityRounds: number;
  probationRounds: number;
  statsEvery: number;
  roundDurationMinutes: number;
  maxRounds: number;
  /** false = embrassades verrouillées pour cette partie (équilibrage). */
  kissesAllowed: boolean;
}

export type Role = "frog" | "princess";
export type PStatus = "active" | "fallen";
export type Phase = "lobby" | "running" | "ended";
export type RoundStatus = "pending" | "open" | "closed";
export type Winner = "frogs" | "princesses" | null;

/** Joueur vu publiquement : jamais de rôle (sauf pour soi-même via `you`). */
export interface PublicPlayer {
  id: string;
  name: string;
  immune: boolean;
  immuneRoundsLeft: number;
}

export interface Stats {
  frogs: number;
  princesses: number;
  princes: number;
  princessesDechues: number;
  princesDechues: number;
  immuns: number;
}

/** Résultat public d'un round : qui a voté contre qui + prince déchu révélé. */
export interface RoundResult {
  roundIndex: number;
  votes: { voterId: string; targetId: string | null }[];
  revealedPrinceId: string | null;
}

export interface PublicRound {
  index: number;
  status: RoundStatus;
  startTime: string;
  endTime: string;
  result: RoundResult | null;
  votesCount: number;
}

export interface GameState {
  id: string;
  name: string;
  phase: Phase;
  winner: Winner;
  config: EtangConfig;
  players: PublicPlayer[];
  rounds: PublicRound[];
  currentRoundIndex: number;
  stats: (Stats & { round: number }) | null;
  endReason: "princessesDechues" | "maxRounds" | "admin" | null;
}

/** Vue privée du joueur connecté (son propre rôle uniquement). */
export interface You {
  id: string;
  name: string;
  role: Role;
  status: PStatus;
  /** true si la joueuse est une princesse du lancement, false si prince transformé. */
  isInitial: boolean;
  immune: boolean;
  immuneRoundsLeft: number;
  probationRoundsLeft: number;
  hasVoted: boolean;
  vote: { assemblyTargetId: string | null; kissTargetId: string | null } | null;
  /** Cibles d'embrassade autorisées (princesse active : uniquement les non-princesses). */
  kissableIds: string[];
  /** Alliés du camp royal (vide pour une grenouille) : princesses et princes, déchus compris. */
  allies: { id: string; name: string; isInitial: boolean; status: PStatus }[];
}

export interface EtangState {
  game: GameState | null;
  you: You | null;
  isAdmin: boolean;
  admin: { players: { id: string; name: string; role: Role | null }[] } | null;
}

export interface CreateGameResponse {
  adminToken: string;
  playerId: string;
  name: string;
}

export interface JoinResponse {
  playerId: string;
  name: string;
  rejoined: boolean;
}
