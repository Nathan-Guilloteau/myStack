// frontend/src/weekend/useWeekendRemoteData.ts — Synchronisation Supabase du week-end.
//
// Le hook conserve un état React immédiatement utilisable, puis :
// - initialise la ligne main avec GET puis PUT si elle est absente ;
// - débounces les PUT de 500 ms avec tout l'état, couleurs comprises ;
// - interroge GET toutes les 4 secondes et applique les versions plus récentes ;
// - garde une seule sauvegarde en vol et réessaie après une erreur réseau ;
// - force une sauvegarde avant fermeture de l'onglet (beforeunload avec keepalive)
//   et quand l'onglet passe en arrière-plan (visibilitychange) ;
// - utilise le contrôle de version optimiste (baseUpdatedAt) : en cas de conflit
//   409 avec un autre participant, fusionne à trois voies (merge.ts) pour ne pas
//   écraser ses ajouts/Modifications, puis réessaie.
// ============================================================

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from "react";

import { apiUrl } from "../api";
import {
  getWeekendState,
  putWeekendState,
  WeekendConflictError,
  type WeekendResponse,
} from "./api";

import { createInitialData, normalizeWeekendData } from "./data";

import { threeWayMerge } from "./merge";

import { normalizeMeals } from "./mealType";

import type { WeekendData } from "./types";

const SAVE_DELAY_MS = 500;
const POLL_INTERVAL_MS = 4000;
const RETRY_DELAY_MS = 4000;
const MAX_SAVE_ATTEMPTS = 5;

export type SyncStatus = "idle" | "saving" | "saved" | "error";

export interface WeekendRemoteData {
  data: WeekendData;
  setData: Dispatch<SetStateAction<WeekendData>>;
  isReady: boolean;
  error: string | null;
  syncStatus: SyncStatus;
  pendingChanges: boolean;
}

/** Dernière version distante connue, servant de base aux écritures conditionnées. */
interface KnownVersion {
  data: WeekendData;
  updatedAt: string;
}

/** Normalise les données brutes de l'API au format WeekendData complet. */
function normalizeRemote(raw: unknown): WeekendData {
  const normalizedData = normalizeWeekendData(raw);
  return { ...normalizedData, meals: normalizeMeals(normalizedData.meals) };
}

/** Fournit l'état partagé et une fonction setData compatible avec les sections. */
export function useWeekendRemoteData(): WeekendRemoteData {
  const [data, setDataState] = useState<WeekendData>(() => createInitialData());
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>("idle");
  const [pendingChanges, setPendingChanges] = useState(false);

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
  // Dernier JSON confirmé comme sauvegardé côté serveur.
  const lastSavedJsonRef = useRef("");
  // Dernière version distante appliquée : base des écritures conditionnées et du merge.
  const baseRef = useRef<KnownVersion | null>(null);

  /** setData reste synchrone pour React tout en marquant l'état comme à sauvegarder. */
  const setData = useCallback<Dispatch<SetStateAction<WeekendData>>>((update) => {
    const next = typeof update === "function" ? update(dataRef.current) : update;
    dataRef.current = next;
    dirtyRef.current = true;
    setPendingChanges(true);
    setSyncStatus("saving");
    setDataState(next);
    scheduleSaveRef.current();
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    let cancelled = false;
    let initializing = false;

    /** Applique une version distante sans la marker comme une modification locale. */
    function applyRemote(remote: WeekendResponse) {
      const normalized = normalizeRemote(remote.data);
      dataRef.current = normalized;
      setDataState(normalized);
      baseRef.current = { data: normalized, updatedAt: remote.updated_at };
      remoteUpdatedAtRef.current = Date.parse(remote.updated_at);
      lastSavedJsonRef.current = JSON.stringify(normalized);
      // Si la normalisation change le JSON (ex. type absent → autre), on la sauvegarde.
      dirtyRef.current = JSON.stringify(normalized) !== JSON.stringify(remote.data);
      setPendingChanges(dirtyRef.current);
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

    /**
     * Écrit l'état local avec contrôle de version. En cas de conflit 409, relit
     * l'état distant, fusionne à trois voies (sans perdre les ajouts des deux
     * côtés) et réessaie, jusqu'à MAX_SAVE_ATTEMPTS tentatives.
     */
    async function saveWithVersionCheck(): Promise<void> {
      for (let attempt = 0; attempt < MAX_SAVE_ATTEMPTS; attempt += 1) {
        const snapshot = dataRef.current;
        const snapshotJson = JSON.stringify(snapshot);
        const base = baseRef.current;

        try {
          const response = await putWeekendState(snapshot, base?.updatedAt);
          if (!mountedRef.current || cancelled) return;
          baseRef.current = { data: snapshot, updatedAt: response.updated_at };
          remoteUpdatedAtRef.current = Date.parse(response.updated_at);
          lastSavedJsonRef.current = snapshotJson;
          if (JSON.stringify(dataRef.current) === snapshotJson) {
            dirtyRef.current = false;
            setPendingChanges(false);
            setSyncStatus("saved");
          }
          return;
        } catch (err) {
          if (!(err instanceof WeekendConflictError)) throw err;
          if (!mountedRef.current || cancelled) return;

          // Conflit : obtiendre l'état distant actuel pour la fusion.
          let remote: WeekendResponse | null = err.current;
          if (!remote) {
            remote = await getWeekendState();
            if (!mountedRef.current || cancelled) return;
          }

          if (!remote) {
            // La ligne a été supprimée entre-temps : on réinitialise la base et
            // on réessaie sans condition de version (première écriture).
            baseRef.current = null;
            continue;
          }

          const remoteData = normalizeRemote(remote.data);
          const baseData = baseRef.current?.data ?? createInitialData();
          const merged = threeWayMerge(baseData, snapshot, remoteData);

          // Répercute la fusion localement : les ajouts de l'autre participant
          // apparaissent aussi à l'écran.
          dataRef.current = merged;
          setDataState(merged);
          baseRef.current = { data: remoteData, updatedAt: remote.updated_at };
          remoteUpdatedAtRef.current = Date.parse(remote.updated_at);
          lastSavedJsonRef.current = JSON.stringify(remoteData);
          // Le tour suivant de la boucle réessaiera l'écriture de la version fusionnée.
        }
      }
      throw new Error("Conflits de synchronisation trop fréquents — réessayez dans un instant.");
    }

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
      setSyncStatus("saving");
      let failed = false;

      try {
        await saveWithVersionCheck();
        if (mountedRef.current && !cancelled) setError(null);
      } catch (err) {
        failed = true;
        if (mountedRef.current && !cancelled) {
          setError(err instanceof Error ? err.message : "Sauvegarde impossible");
          setSyncStatus("error");
        }
      } finally {
        saveInFlightRef.current = false;
        if (!cancelled && mountedRef.current && dirtyRef.current) {
          scheduleSave(failed ? RETRY_DELAY_MS : SAVE_DELAY_MS);
        }
      }
    }

    /** Sauvegarde immédiate sans debounce — utilisée quand l'onglet passe en arrière-plan. */
    async function saveNow() {
      if (
        cancelled ||
        !mountedRef.current ||
        !initializedRef.current ||
        saveInFlightRef.current ||
        !dirtyRef.current
      ) {
        return;
      }
      const snapshotJson = JSON.stringify(dataRef.current);
      if (snapshotJson === lastSavedJsonRef.current) return;
      await save();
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
          baseRef.current = { data: snapshot, updatedAt: response.updated_at };
          remoteUpdatedAtRef.current = Date.parse(response.updated_at);
          lastSavedJsonRef.current = JSON.stringify(snapshot);
          if (JSON.stringify(dataRef.current) === JSON.stringify(snapshot)) {
            dirtyRef.current = false;
            setPendingChanges(false);
            setSyncStatus("saved");
          }
        }

        initializedRef.current = true;
        setIsReady(true);
        setError(null);
        if (dirtyRef.current) scheduleSave();
      } catch (err) {
        if (mountedRef.current && !cancelled) {
          setError(err instanceof Error ? err.message : "Connexion à la base impossible");
          setSyncStatus("error");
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

    /** Sauvegarde best-effort avant fermeture de la page via fetch keepalive. */
    function handleBeforeUnload() {
      if (dirtyRef.current && initializedRef.current && !saveInFlightRef.current) {
        const snapshotJson = JSON.stringify(dataRef.current);
        if (snapshotJson !== lastSavedJsonRef.current) {
          try {
            void fetch(apiUrl("/api/weekend"), {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                data: dataRef.current,
                ...(baseRef.current ? { baseUpdatedAt: baseRef.current.updatedAt } : {}),
              }),
              keepalive: true,
            });
          } catch {
            // best-effort : le navigateur peut refuser, rien à faire de plus.
          }
        }
      }
    }

    /** Sauvegarde quand l'onglet passe en arrière-plan (utile sur mobile). */
    function handleVisibilityChange() {
      if (document.visibilityState === "hidden") {
        void saveNow();
      }
    }

    void initialize();
    pollTimerRef.current = setInterval(() => {
      void poll();
    }, POLL_INTERVAL_MS);

    window.addEventListener("beforeunload", handleBeforeUnload);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      cancelled = true;
      mountedRef.current = false;
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      if (pollTimerRef.current) clearInterval(pollTimerRef.current);
      window.removeEventListener("beforeunload", handleBeforeUnload);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      saveTimerRef.current = null;
      pollTimerRef.current = null;
      scheduleSaveRef.current = () => {};
    };
  }, []);

  return { data, setData, isReady, error, syncStatus, pendingChanges };
}
