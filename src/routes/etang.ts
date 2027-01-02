// ============================================================
// src/routes/etang.ts — Moteur du jeu « L'étang des princesses ».
//
// L'état complet est persisté dans PostgreSQL/Supabase via Prisma (table
// EtangGameState). La variable `game` est seulement un cache chargé au
// démarrage ; chaque mutation est réécrite en base avant la réponse.
//
// Une seule partie active, stockée dans une ligne singleton PostgreSQL.
// Les routes sont montées AVANT l'authentification (voir src/index.ts) :
// les joueurs s'identifient uniquement par leur `playerId` (profil local),
// l'admin par un `adminToken` (header X-Etang-Admin) — jamais de compte.
//
// Règles implémentées (validées avec Nathan) :
//  - rôles cachés : grenouilles vs princesses, répartis aléatoirement au lancement ;
//  - chaque round : vote d'assemblée (majorité, ex-aequo → « Destin de la nature",
//    tirage aléatoire parmi les égalités) + vote « embrasser » : seules les princesses
//    DU LANCEMENT actives peuvent embrasser, et uniquement des grenouilles pures
//    non immunisées (jamais princesse, prince ou déchue ; un prince ne peut pas embrasser) ;
//  - une princesse qui embrasse : son vote d'assemblée est affiché mais NON comptabilisé ;
//  - règle d'équipe : au moins `kissThreshold` princesses actives (ou toutes les princesses
//    actives s'il en reste moins que le seuil) doivent voter « embrasser », sinon AUCUN
//    vote de princesse n'est comptabilisé (ni assemblée, ni embrassade) ;
//  - `kissThreshold` princesses (ou toutes les restantes) sur la MÊME cible → la cible
//    (grenouille ou princesse déchue) devient princesse active et perd toute immunité ;
//  - princesse/prince désigné(e) par l'assemblée → déchue : reste grenouille
//    publiquement, garde son vote d'assemblée, mais ne peut plus embrasser, et pendant
//    `probationRounds` rounds ses votes sont affichés mais non comptabilisés ;
//    si c'est un PRINCE déchu, son identité est révélée publiquement (résultats + enquête) ;
//    si une déchue est désignée une nouvelle fois → AUCUN impact ;
//  - grenouille désignée par erreur → son rôle de grenouille est révélé publiquement et
//    elle est immunisée pendant `immunityRounds` rounds : elle ne peut plus être embrassée,
//    et voter contre elle à l'assemblée est autorisé mais sans effet (pas de prolongation) ;
//  - stats publiques tous les `statsEvery` rounds : nb grenouilles / déchues / princesses,
//    jamais d'identités ;
  //  - victoire : les grenouilles gagnent si TOUTES les princesses INITIALES sont
//    déchues (même si de nouvelles princesses ont été créées par embrassade) ou s'il
//    ne reste aucune princesse active ; les princesses gagnent si au moins une
//    princesse active survit à la fin de la partie.
// ============================================================

import { Router, type Request, type Response } from "express";
import { randomUUID } from "crypto";

import { asyncHandler } from "../auth";
import { loadEtangGame, saveEtangGame } from "../etangStore";

// ------------------------------------------------------------
// Types
// ------------------------------------------------------------

export interface EtangConfig {
  totalPlayers: number; // nombre de joueurs visé (15 par défaut)
  princessCount: number; // princesses initiales (3 par défaut)
  kissThreshold: number; // nb de princesses sur la même cible pour transformer (3)
  immunityRounds: number; // immunité d'une grenouille désignée par erreur (4)
  probationRounds: number; // rounds de probation d'une princesse déchue (2)
  statsEvery: number; // stats publiques tous les N rounds (2)
  roundDurationMinutes: number; // durée par défaut d'un round (240 = 4 h)
  maxRounds: number; // nombre maximum de rounds avant fin de partie (9 par défaut)
  kissesAllowed: boolean; // false = embrassades verrouillées pour cette partie (équilibrage)
}

type Role = "frog" | "princess";
type PStatus = "active" | "fallen";
type Phase = "lobby" | "running" | "ended";
type RoundStatus = "pending" | "open" | "closed";

interface EtangPlayer {
  id: string;
  name: string;
  role: Role;
  status: PStatus; // "fallen" = princesse déchue (reste role "princess" en interne)
  immuneUntilRound: number; // immunisée jusqu'à ce round inclus
  probationUntilRound: number; // votes non comptabilisés jusqu'à ce round inclus
  immuneStartRound: number; // round de la désignation ayant causé l'immunité
  probationStartRound: number; // round de la désignation ayant causé la déchéance
  joinedAt: string;
}

interface EtangVote {
  playerId: string;
  assemblyTargetId: string | null;
  kissTargetId: string | null; // non null = la princesse choisit d'embrasser
  at: string;
}

interface Stats {
  frogs: number; // grenouilles
  princesses: number; // princesses actives (tirage initial)
  princes: number; // princes actifs (grenouilles transformées)
  princessesDechues: number; // princesses du lancement débusquées
  princesDechues: number; // princes transformés débusqués
  immuns: number; // grenouilles actuellement immunisées
}

interface RoundResult {
  roundIndex: number;
  designatedId: string | null;
  designatedEffect: "fallen" | "immune" | "none";
  tie: boolean; // ex-aequo résolu par le Destin de la nature
  kissedIds: string[]; // embrassées (identité du nouveau rôle jamais révélée publiquement)
  voidVotes: number; // votes affichés mais non comptabilisés
  tally: { targetId: string; count: number }[]; // votes comptabilisés par cible
  stats: Stats | null; // publié si ce round est un round de stats
  // Prince déchu révélé publiquement ce round (identité révélée dans les résultats
  // et dans l'enquête de tous les joueurs). Jamais de cible d'embrassade ici.
  revealedPrinceId: string | null;
  // Vue publique des résultats : qui a voté contre qui + prince déchu révélé.
  votes: { voterId: string; targetId: string | null }[];
}

/** Projection publique du résultat d'un round (anti-fuite d'infos de rôles). */
interface PublicRoundResult {
  roundIndex: number;
  votes: { voterId: string; targetId: string | null }[];
  revealedPrinceId: string | null;
}

interface EtangRound {
  index: number; // 1-based
  startTime: string;
  endTime: string;
  status: RoundStatus;
  votes: EtangVote[];
  result: RoundResult | null;
}

interface EtangGame {
  id: string;
  name: string; // nom de la partie choisi à la création
  adminToken: string;
  phase: Phase;
  winner: "frogs" | "princesses" | null;
  config: EtangConfig;
  players: EtangPlayer[];
  rounds: EtangRound[];
  statsPublished: (Stats & { round: number }) | null;
  createdAt: string;
  /** Pourquoi la partie est terminée (affiché dans les résultats de fin). */
  endReason: "princessesDechues" | "maxRounds" | "admin" | null;
  /**Ids des princesses tirées AU LANCEMENT (jamais exposé publiquement).
 *  Règle d'équilibrage : les grenouilles gagnent si TOUTES ces princesses
 *  initiales sont déchues, même si de nouvelles princesses existent. */
  initialPrincessIds: string[];
}

// ------------------------------------------------------------
// Cache en mémoire + config par défaut (l'état persisté est la source de vérité)
// ------------------------------------------------------------

let game: EtangGame | null = null;
let persistenceReady = false;
let initialization: Promise<void> | null = null;

const DEFAULT_CONFIG: EtangConfig = {
  totalPlayers: 15,
  princessCount: 3,
  kissThreshold: 3,
  immunityRounds: 4,
  probationRounds: 2,
  statsEvery: 2,
  roundDurationMinutes: 240,
  maxRounds: 9,
  kissesAllowed: true,
};

/** Charge la partie persistée au démarrage (ou à la première requête si la base était indisponible). */
export function initEtangPersistence(): Promise<void> {
  if (persistenceReady) return Promise.resolve();
  if (!initialization) {
    initialization = (async () => {
      try {
        game = await loadEtangGame<EtangGame>();
        persistenceReady = true;
        console.log(game ? `Partie « L'étang des princesses » restaurée depuis PostgreSQL (${game.name}).` : "Aucune partie persistée pour L'étang des princesses.");
      } catch (err) {
        persistenceReady = false;
        console.error("Persistance PostgreSQL/Supabase indisponible pour L'étang des princesses :", err);
      } finally {
        initialization = null;
      }
    })();
  }
  return initialization;
}

/** Sauvegarde synchrone avec la réponse : une erreur n'est jamais masquée. */
async function persistGame(g: EtangGame | null): Promise<void> {
  if (!persistenceReady) throw new Error("La persistance PostgreSQL/Supabase n'est pas initialisée");
  try {
    await saveEtangGame(g);
  } catch (err) {
    persistenceReady = false;
    throw err;
  }
}

// ------------------------------------------------------------
// Moteur de jeu
// ------------------------------------------------------------

function activePrincesses(g: EtangGame): EtangPlayer[] {
  return g.players.filter((p) => p.role === "princess" && p.status === "active");
}

/** Victoire grenouilles : toutes les princesses INITIALES sont déchues. */
function initialsFallen(g: EtangGame): boolean {
  return (
    g.initialPrincessIds.length > 0 &&
    g.initialPrincessIds.every((id) => g.players.find((p) => p.id === id)?.status === "fallen")
  );
}

function isImmuneAt(p: EtangPlayer, roundIndex: number): boolean {
  return p.immuneUntilRound >= roundIndex;
}

/** Princesses actives du LANCEMENT (seules habilitées à embrasser — pas les princes). */
function activeInitialPrincesses(g: EtangGame): EtangPlayer[] {
  return g.players.filter(
    (p) => g.initialPrincessIds.includes(p.id) && p.role === "princess" && p.status === "active"
  );
}

/** Seuil effectif d'embrassade : kissThreshold, mais toutes les princesses restantes s'il en reste moins. */
function requiredKisses(g: EtangGame): number {
  return Math.min(g.config.kissThreshold, Math.max(activeInitialPrincesses(g).length, 1));
}

/** Clôture d'un round : calcule et applique le résultat, publie les stats, teste la victoire. */
function closeRound(g: EtangGame, r: EtangRound): void {
  if (r.status === "closed") return;
  r.status = "closed";
  const idx = r.index;

  // Seules les princesses du lancement peuvent embrasser (un prince ne peut pas).
  const royals = activeInitialPrincesses(g);
  const princessIds = new Set(royals.map((p) => p.id));
  const required = requiredKisses(g);

  // Embrassades verrouillées pour cette partie : aucun baiser n'est comptabilisé.
  const kissVotes = g.config.kissesAllowed
    ? r.votes.filter((v) => princessIds.has(v.playerId) && v.kissTargetId)
    : [];
  // Règle d'équipe : assez de princesses votent « embrasser », sinon aucun vote du camp ne compte.
  const teamOk = royals.length > 0 && kissVotes.length >= required;

  const voidVoterIds = new Set<string>();
  if (!teamOk) {
    for (const p of royals) voidVoterIds.add(p.id);
  } else {
    // Une princesse qui embrasse : son vote d'assemblée est affiché mais non comptabilisé.
    for (const v of kissVotes) voidVoterIds.add(v.playerId);
  }
  // Princesse déchue en probation : votes affichés mais non comptabilisés.
  for (const p of g.players) {
    if (p.status === "fallen" && idx <= p.probationUntilRound) voidVoterIds.add(p.id);
  }

  // Tally de l'assemblée : votes comptabilisés uniquement. Un vote contre un
  // immunisé est comptabilisé (rien n'interdit de voter contre elle), mais à la
  // désignation ça n'a aucun effet tant qu'elle est immunisée.
  const tally = new Map<string, number>();
  let voidVotes = 0;
  for (const v of r.votes) {
    if (voidVoterIds.has(v.playerId) || !v.assemblyTargetId) {
      voidVotes++;
      continue;
    }
    const target = g.players.find((p) => p.id === v.assemblyTargetId);
    if (!target) {
      voidVotes++;
      continue;
    }
    tally.set(v.assemblyTargetId, (tally.get(v.assemblyTargetId) ?? 0) + 1);
  }

  // Désignation : majorité relative ; ex-aequo → Destin de la nature (aléatoire).
  let designatedId: string | null = null;
  let tie = false;
  if (tally.size > 0) {
    const max = Math.max(...tally.values());
    const top = [...tally.entries()].filter(([, c]) => c === max).map(([id]) => id);
    tie = top.length > 1;
    designatedId = top[Math.floor(Math.random() * top.length)];
  }

  // 1) EMBRASSADES D'ABORD : assez du camp princesse sur la MÊME cible → elle devient
  //    princesse. Règle validée : l'embrassade PRIME sur la désignation du même round
  //    (la transformation lève toute immunité, y compris celle qui serait accordée
  //    plus bas par la désignation).
  const kissTally = new Map<string, number>();
  if (teamOk) {
    for (const v of kissVotes) {
      // Défense en profondeur : une cible déjà immunisée AVANT ce round ne peut pas
      // être embrassée (les votes correspondants sont de toute façon rejetés à la saisie).
      const target = v.kissTargetId ? g.players.find((p) => p.id === v.kissTargetId) : undefined;
      // Seule une grenouille pure non immunisée peut être embrassée.
      if (v.kissTargetId && target && target.role === "frog" && !isImmuneAt(target, idx)) {
        kissTally.set(v.kissTargetId, (kissTally.get(v.kissTargetId) ?? 0) + 1);
      }
    }
  }
  const kissedIds: string[] = [];
  for (const [targetId, count] of kissTally) {
    if (count >= required) kissedIds.push(targetId);
  }
  const transformedIds = new Set<string>();
  for (const id of kissedIds) {
    const t = g.players.find((p) => p.id === id);
    if (t && t.role === "frog") {
      t.role = "princess"; // devient prince
      t.status = "active";
      t.probationUntilRound = 0;
      t.probationStartRound = 0;
      t.immuneUntilRound = 0; // une embrassée n'est jamais immunisée
      t.immuneStartRound = 0;
      transformedIds.add(id);
    }
  }

  // 2) PUIS LA DÉSIGNATION : sans effet sur une joueuse transformée par embrassade
  //    dans ce round (elle reste active).
  let designatedEffect: RoundResult["designatedEffect"] = "none";
  let revealedPrinceId: string | null = null;
  if (designatedId) {
    const d = g.players.find((p) => p.id === designatedId)!;
    if (transformedIds.has(designatedId)) {
      designatedEffect = "none"; // embrassade prioritaire : la désignation est neutralisée
    } else if (d.role === "princess" && d.status === "active") {
      // Princesse/prince démasqué(e) → déchue (probation). Un PRINCE déchu voit son
      // identité révélée publiquement (résultats + enquête de tous les joueurs).
      d.status = "fallen";
      d.probationUntilRound = idx + g.config.probationRounds;
      d.probationStartRound = idx;
      designatedEffect = "fallen";
      if (!g.initialPrincessIds.includes(d.id)) revealedPrinceId = d.id;
    } else if (d.status === "fallen") {
      // Règle : désigner une nouvelle fois une déchue n'a AUCUN impact.
      designatedEffect = "none";
    } else if (isImmuneAt(d, idx)) {
      // Déjà immunisée : voter contre elle est autorisé mais sans effet
      // (l'immunité n'est PAS prolongée).
      designatedEffect = "none";
    } else {
      // Grenouille désignée par erreur → rôle de grenouille révélé + immunité.
      d.immuneUntilRound = idx + g.config.immunityRounds;
      d.immuneStartRound = idx;
      designatedEffect = "immune";
    }
  }

  // Stats publiques tous les `statsEvery` rounds (comptes uniquement, jamais d'identités).
  let stats: Stats | null = null;
  if (idx % g.config.statsEvery === 0) {
    const isInitial = (p: EtangPlayer) => g.initialPrincessIds.includes(p.id);
    stats = {
      frogs: g.players.filter((p) => p.role === "frog").length,
      princesses: g.players.filter((p) => isInitial(p) && p.status === "active").length,
      princes: g.players.filter((p) => !isInitial(p) && p.role === "princess" && p.status === "active").length,
      princessesDechues: g.players.filter((p) => isInitial(p) && p.status === "fallen").length,
      princesDechues: g.players.filter((p) => !isInitial(p) && p.status === "fallen").length,
      immuns: g.players.filter((p) => isImmuneAt(p, idx)).length,
    };
    g.statsPublished = { ...stats, round: idx };
  }

  r.result = {
    roundIndex: idx,
    designatedId,
    designatedEffect,
    tie,
    kissedIds,
    voidVotes,
    tally: [...tally.entries()].map(([targetId, count]) => ({ targetId, count })),
    stats,
    revealedPrinceId,
    votes: r.votes.map((v) => ({ voterId: v.playerId, targetId: v.assemblyTargetId })),
  };

  // Victoire grenouilles : toutes les princesses INITIALES déchues (même si de
  // nouvelles princesses existent) ou plus aucune princesse active → fin immédiate.
  if (initialsFallen(g) || activePrincesses(g).length === 0) {
    g.phase = "ended";
    g.winner = "frogs";
    g.endReason = "princessesDechues";
  } else if (idx >= g.config.maxRounds) {
    // Fin de partie : le nombre maximum de rounds est atteint.
    // Au moins une princesse du lancement est encore active → camp royal gagnant.
    g.phase = "ended";
    g.winner = "princesses";
    g.endReason = "maxRounds";
  }
}

/** Transitions automatiques à la lecture : clôture à endTime, ouverture à startTime.
 *  Garde-fou : un seul round ouvert à la fois — un round planifié ne s'ouvre que
 *  quand aucun round antérieur n'est encore ouvert. */
function maybeAdvance(g: EtangGame): boolean {
  if (g.phase !== "running") return false;
  let changed = false;
  const now = new Date();
  for (const r of g.rounds) {
    if (r.status === "open" && now >= new Date(r.endTime)) {
      closeRound(g, r);
      changed = true;
    }
  }
  if (!g.rounds.some((r) => r.status === "open")) {
    for (const r of g.rounds) {
      if (r.status === "pending" && now >= new Date(r.startTime)) {
        r.status = "open";
        changed = true;
        break;
      }
    }
  }
  return changed;
}

function currentRound(g: EtangGame): EtangRound | null {
  return g.rounds.length > 0 ? g.rounds[g.rounds.length - 1] : null;
}

// ------------------------------------------------------------
// Vues (sanitisation : un joueur ne voit que son propre rôle ;
// l'admin ne voit les rôles qu'en lobby, jamais en partie lancée)
// ------------------------------------------------------------

function publicPlayers(g: EtangGame, now: Date) {
  const cur = currentRound(g);
  const idx = cur ? cur.index : 0;
  return g.players.map((p) => ({
    id: p.id,
    name: p.name,
    immune: isImmuneAt(p, idx),
    immuneRoundsLeft: Math.max(0, p.immuneUntilRound - Math.max(idx, p.immuneStartRound + 1) + 1),
  }));
}

function publicRounds(g: EtangGame) {
  return g.rounds.map((r) => {
    // Résultat public réduit : uniquement les votes "X a voté contre Y" d'un
    // round clôturé. Jamais kissedIds / voidVotes / tally / stats en clair ici.
    const publicResult: PublicRoundResult | null = r.result
      ? { roundIndex: r.result.roundIndex, votes: r.result.votes, revealedPrinceId: r.result.revealedPrinceId }
      : null;
    return {
      index: r.index,
      status: r.status,
      startTime: r.startTime,
      endTime: r.endTime,
      result: publicResult,
      votesCount: r.votes.length,
    };
  });
}

function stateFor(g: EtangGame, viewerId: string | null, isAdmin: boolean) {
  const now = new Date();
  const cur = currentRound(g);
  const you = viewerId ? g.players.find((p) => p.id === viewerId) : undefined;
  const yourVote = cur ? cur.votes.find((v) => v.playerId === viewerId) : undefined;
  const roundIdx = cur ? cur.index : 0;
  // Liste des cibles d'embrassade autorisées : seules les princesses du lancement
  // peuvent embrasser, et uniquement des grenouilles pures non immunisées (jamais
  // une princesse, un prince, une déchue, ou un immunisé).
  const canKiss =
    g.config.kissesAllowed &&
    you && you.role === "princess" && you.status === "active" && g.initialPrincessIds.includes(you.id);
  const kissableIds = canKiss
    ? g.players.filter((p) => p.id !== you.id && p.role === "frog" && !isImmuneAt(p, roundIdx)).map((p) => p.id)
    : [];
  return {
    game: {
      id: g.id,
      name: g.name,
      phase: g.phase,
      winner: g.winner,
      config: g.config,
      players: publicPlayers(g, now),
      rounds: publicRounds(g),
      currentRoundIndex: cur ? cur.index : 0,
      stats: g.statsPublished,
      endReason: g.endReason,
    },
    you: you
      ? {
          id: you.id,
          name: you.name,
          role: you.role,
          status: you.status,
          // Alliés du camp royal visibles UNIQUEMENT si soi-même on en fait partie
          // (princesse du lancement ou prince) : jamais exposés aux grenouilles.
          allies:
            you.role === "princess"
              ? g.players
                  .filter((p) => p.id !== you.id && p.role === "princess")
                  .map((p) => ({
                    id: p.id,
                    name: p.name,
                    isInitial: g.initialPrincessIds.includes(p.id),
                    status: p.status,
                  }))
              : [],
          // « princesse » = joyeuse du lancement ; « prince » = grenouille transformée.
          // Info privée du joueur sur SON propre rôle uniquement.
          isInitial: g.initialPrincessIds.includes(you.id),
          immune: cur ? isImmuneAt(you, cur.index) : false,
          // Rounds restants EN INCLUANT le round en cours, en commençant au round
          // suivant la désignation (le round de la désignation elle-même compte pour plein).
          immuneRoundsLeft: cur
            ? Math.max(0, you.immuneUntilRound - Math.max(cur.index, you.immuneStartRound + 1) + 1)
            : 0,
          probationRoundsLeft: cur
            ? Math.max(0, you.probationUntilRound - Math.max(cur.index, you.probationStartRound + 1) + 1)
            : 0,
          hasVoted: !!yourVote,
          vote: yourVote
            ? { assemblyTargetId: yourVote.assemblyTargetId, kissTargetId: yourVote.kissTargetId }
            : null,
          kissableIds,
        }
      : null,
    isAdmin,
    // Anti-triche : l'admin ne voit les rôles qu'avant le lancement de la partie.
    admin: isAdmin
      ? {
          players: g.players.map((p) => ({
            id: p.id,
            name: p.name,
            role: g.phase === "lobby" ? p.role : null,
          })),
        }
      : null,
  };
}

/** Construit la vue sanitized, persiste les transitions éventuelles, puis répond. */
async function sendState(
  res: Response,
  g: EtangGame,
  viewerId: string | null,
  isAdmin: boolean,
  onlyIfAdvanced = false
): Promise<void> {
  const advanced = maybeAdvance(g);
  const state = stateFor(g, viewerId, isAdmin);
  // Les mutations apelantes sauvegardent toujours ; une simple consultation
  // n’écrit en base que si le temps a provoqué une transition de round.
  if (!onlyIfAdvanced || advanced) await persistGame(g);
  res.json(state);
}

function isAdminRequest(g: EtangGame | null, req: Request): boolean {
  return !!g && req.headers["x-etang-admin"] === g.adminToken;
}

function requireAdmin(g: EtangGame | null, req: Request, res: Response): g is EtangGame {
  if (!g) {
    res.status(404).json({ error: "Aucune partie n'existe encore" });
    return false;
  }
  if (!isAdminRequest(g, req)) {
    res.status(403).json({ error: "Token admin invalide" });
    return false;
  }
  return true;
}

function parseConfig(body: unknown): EtangConfig {
  const raw = (body ?? {}) as Partial<Record<keyof EtangConfig, unknown>>;
  const num = (key: Exclude<keyof EtangConfig, "kissesAllowed">, min: number, max: number): number => {
    const v = raw[key];
    const n = typeof v === "number" && Number.isFinite(v) ? v : DEFAULT_CONFIG[key];
    return Math.min(max, Math.max(min, Math.round(n)));
  };
  return {
    totalPlayers: num("totalPlayers", 4, 60),
    princessCount: num("princessCount", 1, 20),
    kissThreshold: num("kissThreshold", 1, 20),
    immunityRounds: num("immunityRounds", 0, 30),
    probationRounds: num("probationRounds", 0, 30),
    statsEvery: num("statsEvery", 1, 10),
    roundDurationMinutes: num("roundDurationMinutes", 5, 7 * 24 * 60),
    maxRounds: num("maxRounds", 1, 100),
    kissesAllowed: typeof raw.kissesAllowed === "boolean" ? raw.kissesAllowed : true,
  };
}

// ------------------------------------------------------------
// Router
// ------------------------------------------------------------

const router = Router();

// Ne jamais servir une partie en mémoire si sa persistance n'a pas pu être
// chargée : en production, une base indisponible doit être visible, pas silencieuse.
router.use(
  asyncHandler(async (_req, res, next) => {
    await initEtangPersistence();
    if (!persistenceReady) {
      res.status(503).json({ error: "La persistance PostgreSQL/Supabase est indisponible" });
      return;
    }
    next();
  })
);

/** GET /api/etang/state?playerId=... — état public + vue privée du joueur (+ admin si token). */
router.get(
  "/state",
  asyncHandler(async (req, res) => {
    const g = game;
    if (!g) {
      res.json({ game: null, you: null, isAdmin: false, admin: null });
      return;
    }
    const playerId = typeof req.query.playerId === "string" ? req.query.playerId : null;
    await sendState(res, g, playerId, isAdminRequest(g, req), true);
  })
);

/** POST /api/etang/game — crée (ou réinitialise, admin) la partie en lobby. Body: { name, gameName?, config? }. */
router.post(
  "/game",
  asyncHandler(async (req, res) => {
    const name = typeof req.body?.name === "string" ? req.body.name.trim().slice(0, 40) : "";
    if (!name) {
      res.status(400).json({ error: "Le nom de l'admin est requis" });
      return;
    }
    const gameName =
      typeof req.body?.gameName === "string" && req.body.gameName.trim()
        ? req.body.gameName.trim().slice(0, 60)
        : `L'étang de ${name}`;
    if (game && !isAdminRequest(game, req)) {
      res.status(409).json({ error: "Une partie existe déjà (réinitialisation réservée à l'admin)" });
      return;
    }
    const config = parseConfig(req.body?.config);
    if (config.princessCount >= config.totalPlayers) {
      res.status(400).json({ error: "Il faut plus de grenouilles que de princesses" });
      return;
    }
    const adminToken = randomUUID();
    const adminPlayer: EtangPlayer = {
      id: randomUUID(),
      name,
      role: "frog", // rôle réel tiré au lancement
      status: "active",
      immuneUntilRound: 0,
      probationUntilRound: 0,
      immuneStartRound: 0,
      probationStartRound: 0,
      joinedAt: new Date().toISOString(),
    };
    game = {
      id: randomUUID(),
      name: gameName,
      adminToken,
      phase: "lobby",
      winner: null,
      config,
      players: [adminPlayer],
      rounds: [],
      statsPublished: null,
      createdAt: new Date().toISOString(),
      initialPrincessIds: [],
      endReason: null,
    };
    await persistGame(game);
    res.json({ adminToken, playerId: adminPlayer.id, name: adminPlayer.name });
  })
);

/** POST /api/etang/join — rejoint la partie (lobby uniquement). Body: { playerId?, name }. */
router.post(
  "/join",
  asyncHandler(async (req, res) => {
    if (!game) {
      res.status(404).json({ error: "Aucune partie n'existe encore" });
      return;
    }
    if (maybeAdvance(game)) await persistGame(game);
    const name = typeof req.body?.name === "string" ? req.body.name.trim().slice(0, 40) : "";
    if (!name) {
      res.status(400).json({ error: "Le nom est requis" });
      return;
    }
    // Reconnexion : playerId connu → on rend le profil existant.
    const existingId = typeof req.body?.playerId === "string" ? req.body.playerId : null;
    const existing = existingId ? game.players.find((p) => p.id === existingId) : undefined;
    if (existing) {
      await persistGame(game);
      res.json({ playerId: existing.id, name: existing.name, rejoined: true });
      return;
    }
    if (game.phase !== "lobby") {
      res.status(409).json({ error: "La partie a déjà commencé" });
      return;
    }
    if (game.players.some((p) => p.name.toLowerCase() === name.toLowerCase())) {
      res.status(409).json({ error: "Ce nom est déjà pris" });
      return;
    }
    // Plafond de joueurs : config.totalPlayers est une vraie limite.
    if (game.players.length >= game.config.totalPlayers) {
      res.status(409).json({ error: "La partie est complète" });
      return;
    }
    const player: EtangPlayer = {
      id: randomUUID(),
      name,
      role: "frog",
      status: "active",
      immuneUntilRound: 0,
      probationUntilRound: 0,
      immuneStartRound: 0,
      probationStartRound: 0,
      joinedAt: new Date().toISOString(),
    };
    game.players.push(player);
    await persistGame(game);
    res.json({ playerId: player.id, name: player.name, rejoined: false });
  })
);

/** PATCH /api/etang/game — admin : modifie une règle de la partie (ex. { kissesAllowed: false }). */
router.patch(
  "/game",
  asyncHandler(async (req, res) => {
    if (!requireAdmin(game, req, res)) return;
    const g = game!;
    if (typeof req.body?.kissesAllowed === "boolean") {
      g.config.kissesAllowed = req.body.kissesAllowed;
    }
    await persistGame(g);
    await sendState(res, g, null, true);
  })
);

/** POST /api/etang/launch — admin : tire les rôles et ouvre la partie. Body: { startTime?, endTime? }. */
router.post(
  "/launch",
  asyncHandler(async (req, res) => {
    if (!requireAdmin(game, req, res)) return;
    const g = game!;
    if (g.phase !== "lobby") {
      res.status(409).json({ error: "La partie est déjà lancée ou terminée" });
      return;
    }
    if (g.players.length < 4) {
      res.status(400).json({ error: "Il faut au moins 4 joueurs pour lancer" });
      return;
    }
    if (g.config.princessCount >= g.players.length) {
      res.status(400).json({ error: "Il faut plus de joueurs que de princesses" });
      return;
    }
    // Tirage aléatoire des rôles.
    const shuffled = [...g.players].sort(() => Math.random() - 0.5);
    shuffled.forEach((p, i) => {
      p.role = i < g.config.princessCount ? "princess" : "frog";
      p.status = "active";
      p.immuneUntilRound = 0;
      p.probationUntilRound = 0;
      p.immuneStartRound = 0;
      p.probationStartRound = 0;
    });
    // Mémorise les princesses initiales pour la condition de victoire grenouilles.
    g.initialPrincessIds = shuffled.filter((p) => p.role === "princess").map((p) => p.id);
    g.phase = "running";
    // Stats de base publiées dès le lancement (round 0) : composition initiale,
    // puis mises à jour tous les `statsEvery` rounds à la clôture (voir closeRound).
    g.statsPublished = {
      frogs: g.players.filter((p) => p.role === "frog").length,
      princesses: g.initialPrincessIds.length,
      princes: 0,
      princessesDechues: 0,
      princesDechues: 0,
      immuns: 0,
      round: 0,
    };
    const now = new Date();
    const start = req.body?.startTime ? new Date(req.body.startTime) : now;
    const end = req.body?.endTime
      ? new Date(req.body.endTime)
      : new Date(start.getTime() + g.config.roundDurationMinutes * 60_000);
    g.rounds = [
      {
        index: 1,
        startTime: start.toISOString(),
        endTime: end.toISOString(),
        status: now >= start ? "open" : "pending",
        votes: [],
        result: null,
      },
    ];
    await sendState(res, g, null, true);
  })
);

/** POST /api/etang/rounds — admin : ajoute un round planifié. Body: { startTime, endTime }. */
router.post(
  "/rounds",
  asyncHandler(async (req, res) => {
    if (!requireAdmin(game, req, res)) return;
    const g = game!;
    if (g.phase !== "running") {
      res.status(409).json({ error: "La partie n'est pas en cours" });
      return;
    }
    const start = new Date(req.body?.startTime);
    const end = new Date(req.body?.endTime);
    if (isNaN(start.getTime()) || isNaN(end.getTime()) || end <= start) {
      res.status(400).json({ error: "startTime/endTime invalides (end > start requis)" });
      return;
    }
    // Garde-fou : ne s'ouvre pas si un round antérieur est encore ouvert.
    const anyOpen = g.rounds.some((r) => r.status === "open");
    const r: EtangRound = {
      index: g.rounds.length + 1,
      startTime: start.toISOString(),
      endTime: end.toISOString(),
      status: !anyOpen && new Date() >= start ? "open" : "pending",
      votes: [],
      result: null,
    };
    g.rounds.push(r);
    await sendState(res, g, null, true);
  })
);

/** POST /api/etang/rounds/:index/open — admin : ouvre un round maintenant. */
router.post(
  "/rounds/:index/open",
  asyncHandler(async (req, res) => {
    if (!requireAdmin(game, req, res)) return;
    const g = game!;
    const r = g.rounds.find((x) => x.index === Number(req.params.index));
    if (!r) {
      res.status(404).json({ error: "Round introuvable" });
      return;
    }
    if (r.status === "closed") {
      res.status(409).json({ error: "Round déjà clôturé" });
      return;
    }
    if (r.status === "open") {
      res.status(409).json({ error: "Round déjà ouvert" });
      return;
    }
    if (g.rounds.some((x) => x.status === "open" && x.index !== r.index)) {
      res.status(409).json({ error: "Clôture le round précédent d'abord" });
      return;
    }
    r.status = "open";
    r.startTime = new Date().toISOString();
    await sendState(res, g, null, true);
  })
);

/** POST /api/etang/rounds/:index/close — admin : clôture un round et calcule le résultat. */
router.post(
  "/rounds/:index/close",
  asyncHandler(async (req, res) => {
    if (!requireAdmin(game, req, res)) return;
    const g = game!;
    const r = g.rounds.find((x) => x.index === Number(req.params.index));
    if (!r) {
      res.status(404).json({ error: "Round introuvable" });
      return;
    }
    if (r.status === "pending") r.status = "open";
    closeRound(g, r);
    await sendState(res, g, null, true);
  })
);

/** PATCH /api/etang/rounds/:index — admin : modifie les horaires d'un round ouvert ou planifié. */
router.patch(
  "/rounds/:index",
  asyncHandler(async (req, res) => {
    if (!requireAdmin(game, req, res)) return;
    const g = game!;
    const r = g.rounds.find((x) => x.index === Number(req.params.index));
    if (!r) {
      res.status(404).json({ error: "Round introuvable" });
      return;
    }
    if (r.status === "closed") {
      res.status(409).json({ error: "Round déjà clôturé, horaires non modifiables" });
      return;
    }
    const newStart = req.body?.startTime !== undefined ? new Date(req.body.startTime) : null;
    const newEnd = req.body?.endTime !== undefined ? new Date(req.body.endTime) : null;
    if (newStart && isNaN(newStart.getTime())) {
      res.status(400).json({ error: "startTime invalide" });
      return;
    }
    if (newEnd && isNaN(newEnd.getTime())) {
      res.status(400).json({ error: "endTime invalide" });
      return;
    }
    const start = newStart ?? new Date(r.startTime);
    const end = newEnd ?? new Date(r.endTime);
    if (end <= start) {
      res.status(400).json({ error: "endTime doit être après startTime" });
      return;
    }
    r.startTime = start.toISOString();
    r.endTime = end.toISOString();
    if (maybeAdvance(g)) await persistGame(g);
    await sendState(res, g, null, true);
  })
);

/** DELETE /api/etang/rounds/:index — admin : supprime un round planifié (jamais un round ouvert ou clôturé). */
router.delete(
  "/rounds/:index",
  asyncHandler(async (req, res) => {
    if (!requireAdmin(game, req, res)) return;
    const g = game!;
    const idx = Number(req.params.index);
    const r = g.rounds.find((x) => x.index === idx);
    if (!r) {
      res.status(404).json({ error: "Round introuvable" });
      return;
    }
    if (r.status !== "pending") {
      res.status(409).json({ error: "Seul un round planifié (non ouvert) peut être supprimé" });
      return;
    }
    g.rounds = g.rounds.filter((x) => x.index !== idx);
    if (maybeAdvance(g)) await persistGame(g);
    await sendState(res, g, null, true);
  })
);

/** POST /api/etang/vote — joueur : enregistre/met à jour son vote du round courant. */
router.post(
  "/vote",
  asyncHandler(async (req, res) => {
    if (!game) {
      res.status(404).json({ error: "Aucune partie n'existe encore" });
      return;
    }
    if (maybeAdvance(game)) await persistGame(game);
    const g = game!;
    if (g.phase !== "running") {
      res.status(409).json({ error: "La partie n'est pas en cours" });
      return;
    }
    const playerId = typeof req.body?.playerId === "string" ? req.body.playerId : "";
    const player = g.players.find((p) => p.id === playerId);
    if (!player) {
      res.status(404).json({ error: "Joueur inconnu (rejoins la partie d'abord)" });
      return;
    }
    const round = currentRound(g);
    if (!round || round.status !== "open") {
      res.status(409).json({ error: "Aucun round ouvert actuellement" });
      return;
    }
    const assemblyTargetId = typeof req.body?.assemblyTargetId === "string" ? req.body.assemblyTargetId : null;
    const target = assemblyTargetId ? g.players.find((p) => p.id === assemblyTargetId) : undefined;
    // Un immunisé PEUT être visé par un vote d'assemblée (le vote compte mais n'a
    // aucun effet tant qu'il est immunisé) ; seul le soi-même est interdit.
    if (!target || target.id === player.id) {
      res.status(400).json({ error: "Cible d'assemblée invalide (soi-même)" });
      return;
    }
    // Seules les princesses DU LANCEMENT actives peuvent embrasser (un prince ne peut pas),
    // et uniquement si les embrassades ne sont pas verrouillées pour cette partie.
    const canKiss =
      g.config.kissesAllowed &&
      player.role === "princess" && player.status === "active" && g.initialPrincessIds.includes(player.id);
    let kissTargetId: string | null = null;
    if (canKiss && typeof req.body?.kissTargetId === "string" && req.body.kissTargetId) {
      const kissTarget = g.players.find((p) => p.id === req.body.kissTargetId);
      if (!kissTarget || kissTarget.id === player.id) {
        res.status(400).json({ error: "Cible d'embrassade invalide" });
        return;
      }
      // On ne peut embrasser que des grenouilles pures (jamais princesse, prince, déchue).
      if (kissTarget.role !== "frog") {
        res.status(400).json({ error: "Seules les grenouilles peuvent être embrassées" });
        return;
      }
      // Une grenouille immunisée ne peut plus être embrassée.
      if (isImmuneAt(kissTarget, round.index)) {
        res.status(400).json({ error: "Impossible d'embrasser un joueur immunisé" });
        return;
      }
      kissTargetId = kissTarget.id;
    }
    const vote: EtangVote = {
      playerId: player.id,
      assemblyTargetId: target.id,
      kissTargetId,
      at: new Date().toISOString(),
    };
    const existing = round.votes.findIndex((v) => v.playerId === player.id);
    if (existing >= 0) round.votes[existing] = vote;
    else round.votes.push(vote);
    await sendState(res, g, player.id, false);
  })
);

/** POST /api/etang/end — admin : termine la partie (victoire des princesses si au moins une active). */
router.post(
  "/end",
  asyncHandler(async (req, res) => {
    if (!requireAdmin(game, req, res)) return;
    const g = game!;
    if (g.phase === "ended") {
      res.status(409).json({ error: "Partie déjà terminée" });
      return;
    }
    if (maybeAdvance(g)) await persistGame(g);
    for (const r of g.rounds) if (r.status !== "closed") closeRound(g, r);
    g.phase = "ended";
    g.winner = initialsFallen(g) || activePrincesses(g).length === 0 ? "frogs" : "princesses";
    g.endReason = "admin";
    await sendState(res, g, null, true);
  })
);

export default router;
