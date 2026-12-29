// ============================================================
// frontend/src/etang/useEtang.ts — Polling de l'état de la partie.
//
// Interroge GET /api/etang/state toutes les 3 s (avec le playerId du profil
// local et, si présent, le token admin) : chaque joueur voit ainsi en direct
// l'avancement des rounds, les résultats et ses propres infos privées.
// ============================================================

import { useCallback, useEffect, useRef, useState } from "react";

import { fetchState } from "./api";
import type { EtangProfile } from "./profile";
import type { EtangState } from "./types";

const POLL_INTERVAL_MS = 3000;

export interface EtangLive {
  state: EtangState | null;
  error: string | null;
  reload: () => Promise<void>;
}

export function useEtang(profile: EtangProfile | null): EtangLive {
  const [state, setState] = useState<EtangState | null>(null);
  const [error, setError] = useState<string | null>(null);
  const mountedRef = useRef(true);
  const profileRef = useRef(profile);
  profileRef.current = profile;

  const reload = useCallback(async () => {
    const p = profileRef.current;
    try {
      const next = await fetchState(p?.playerId ?? null, p?.adminToken ?? null);
      if (!mountedRef.current) return;
      setState(next);
      setError(null);
    } catch (err) {
      if (!mountedRef.current) return;
      setError(err instanceof Error ? err.message : "Erreur réseau");
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    reload();
    const timer = setInterval(reload, POLL_INTERVAL_MS);
    return () => {
      mountedRef.current = false;
      clearInterval(timer);
    };
  }, [reload, profile?.playerId, profile?.adminToken]);

  return { state, error, reload };
}

/** Horloge locale (tick chaque seconde) pour les comptes à rebours. */
export function useNow(intervalMs = 1000): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs]);
  return now;
}

