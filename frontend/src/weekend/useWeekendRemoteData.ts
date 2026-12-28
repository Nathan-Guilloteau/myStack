// frontend/src/weekend/useWeekendRemoteData.ts — Synchronisation Supabase du week-end.
//
// Le hook conserve un état React immédiatement utilisable, puis :
// - initialise la ligne main avec GET puis PUT si elle est absente ;
// - débounces les PUT de 500 ms avec tout l'état, couleurs comprises ;
// - interroge GET toutes les 4 secondes et applique les versions plus récentes ;
// - garde une seule sauvegarde en vol et réessaie après une erreur réseau.
// Conflits : last-write-wins, comme accepté pour ce MVP.
// ============================================================

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from "react";

import { getWeekendState, putWeekendState, type WeekendResponse } from "./api";
import { createInitialData, normalizeWeekendData } from "./data";
import { normalizeMeals } from "./mealType";
import type { WeekendData } from "./types";

const SAVE_DELAY_MS = 500;
const POLL_INTERVAL_MS = 4000;
const RETRY_DELAY_MS = 4000;

export interface WeekendRemoteData {
  data: WeekendData;
  setData: Dispatch<SetStateAction<WeekendData>>;
  isReady: boolean;
  error: string | null;
}

/** Fournit l'état partagé et une fonction setData compatible avec les sections. */
export function useWeekendRemoteData(): WeekendRemoteData {
  const [data, setDataState] = useState<WeekendData>(() => createInitialData());
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Les refs conservent la valeur la plus récente pendant les appels asynchrones.
  const dataRef = useRef(data);
  const initializedRef = useRef(false);
  const dirtyRef = useRef(false);
  const remoteUpdatedAtRef = useRef(0);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const pollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const saveInFlightRef = useRef(false);
  const mountedRef = useRef(true);
  const scheduleSaveRef = useRef<(delay?: number) => void>(() => {});

  /** setData reste synchrone pour React tout en marquant l'état comme à sauvegarder. */
  const setData = useCallback<Dispatch<SetStateAction<WeekendData>>>((update) => {
    const next = typeof update === "function" ? update(dataRef.current) : update;
    dataRef.current = next;
    dirtyRef.current = true;
    setDataState(next);
    scheduleSaveRef.current();
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    let cancelled = false;
    let initializing = false;

    /** Applique une version distante sans la marker comme une modification locale. */
    function applyRemote(remote: WeekendResponse) {
      const normalizedData = normalizeWeekendData(remote.data);
      const normalized = {
        ...normalizedData,
        meals: normalizeMeals(normalizedData.meals),
      };
      dataRef.current = normalized;
      setDataState(normalized);
      remoteUpdatedAtRef.current = Date.parse(remote.updated_at);
      // Si la normalisation change le JSON (ex. type absent → autre), on la sauvegarde.
      dirtyRef.current = JSON.stringify(normalized) !== JSON.stringify(remote.data);
      if (dirtyRef.current) scheduleSave();
    }

    /** Programme un PUT unique ; les appels pendant un PUT sont regroupés. */
    function scheduleSave(delay = SAVE_DELAY_MS) {
      if (
        cancelled ||
        !mountedRef.current ||
        !initializedRef.current ||
        !dirtyRef.current ||
        saveInFlightRef.current
      ) {
        return;
      }
      // Chaque édition reporte le délai : c'est bien un debounce, pas un throttle.
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(() => {
        saveTimerRef.current = null;
        void save();
      }, delay);
    }
    scheduleSaveRef.current = scheduleSave;

    /** Sauvegarde l'instantané courant ; une édition pendant le PUT sera rejouée. */
    async function save() {
      if (
        cancelled ||
        !mountedRef.current ||
        !initializedRef.current ||
        saveInFlightRef.current ||
        !dirtyRef.current
      ) {
        return;
      }
      saveInFlightRef.current = true;
      const snapshot = dataRef.current;
      const snapshotJson = JSON.stringify(snapshot);
      let failed = false;

      try {
        const response = await putWeekendState(snapshot);
        if (!mountedRef.current || cancelled) return;
        remoteUpdatedAtRef.current = Date.parse(response.updated_at);
        if (JSON.stringify(dataRef.current) === snapshotJson) dirtyRef.current = false;
        setError(null);
      } catch (err) {
        failed = true;
        if (mountedRef.current && !cancelled) {
          setError(err instanceof Error ? err.message : "Sauvegarde impossible");
        }
      } finally {
        saveInFlightRef.current = false;
        if (!cancelled && mountedRef.current && dirtyRef.current) {
          scheduleSave(failed ? RETRY_DELAY_MS : SAVE_DELAY_MS);
        }
      }
    }

    /** Charge l'état distant ou crée la ligne main lors d'un premier GET 404. */
    async function initialize() {
      if (!mountedRef.current || initializedRef.current || initializing) return;
      initializing = true;

      try {
        const remote = await getWeekendState();
        if (!mountedRef.current || cancelled) return;

        if (remote && !dirtyRef.current) {
          applyRemote(remote);
        } else {
          // 404, ou modifications locales pendant le chargement : on écrit l'état courant.
          const snapshot = dataRef.current;
          const response = await putWeekendState(snapshot);
          if (!mountedRef.current || cancelled) return;
          remoteUpdatedAtRef.current = Date.parse(response.updated_at);
          if (JSON.stringify(dataRef.current) === JSON.stringify(snapshot)) {
            dirtyRef.current = false;
          }
        }

        initializedRef.current = true;
        setIsReady(true);
        setError(null);
        if (dirtyRef.current) scheduleSave();
      } catch (err) {
        if (mountedRef.current && !cancelled) {
          setError(err instanceof Error ? err.message : "Connexion à la base impossible");
        }
      } finally {
        initializing = false;
      }
    }

    /** Poll : ne remplace jamais une modification locale pas encore sauvegardée. */
    async function poll() {
      if (!mountedRef.current || cancelled) return;
      if (!initializedRef.current) {
        await initialize();
        return;
      }
      if (saveInFlightRef.current || saveTimerRef.current || dirtyRef.current) return;

      try {
        const remote = await getWeekendState();
        if (!remote || !mountedRef.current || cancelled) return;
        // Une édition locale peut arriver pendant le GET : ne pas l'écraser.
        if (dirtyRef.current || saveInFlightRef.current || saveTimerRef.current) return;
        const remoteTime = Date.parse(remote.updated_at);
        if (remoteTime > remoteUpdatedAtRef.current) {
          applyRemote(remote);
          setError(null);
        }
      } catch (err) {
        if (mountedRef.current && !cancelled) {
          setError(err instanceof Error ? err.message : "Synchronisation impossible");
        }
      }
    }

    void initialize();
    pollTimerRef.current = setInterval(() => {
      void poll();
    }, POLL_INTERVAL_MS);

    return () => {
      cancelled = true;
      mountedRef.current = false;
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      if (pollTimerRef.current) clearInterval(pollTimerRef.current);
      saveTimerRef.current = null;
      pollTimerRef.current = null;
      scheduleSaveRef.current = () => {};
    };
  }, []);

  return { data, setData, isReady, error };
}
