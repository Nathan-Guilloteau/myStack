// ============================================================
// frontend/src/weekend/merge.ts — Fusion à trois voies (three-way merge).
//
// Sert à ne PAS perdre les modifications d'un participant quand deux clients
// écrivent simultanément sur l'état partagé (l'ancien mode last-write-wins
// réécrivait tout le document et effaçait les ajouts de l'autre).
//
//   base   : dernier état distant connu du client (les modifs locales en sont parties)
//   local  : état local modifié par l'utilisateur
//   remote : état distant actuel, relu après un conflit 409
//
// Règles par valeur :
//   - local == base   → prendre remote (seul le distant a changé)
//   - remote == base  → prendre local  (seul le local a changé)
//   - local == remote → prendre l'un des deux
//   - sinon, fusion récursive :
//     - objets      → union des clés, fusion champ par champ
//     - tableaux d'entités (objets avec `id`) → fusion par id : ajouts,
//       suppressions et modifications des deux côtés sont conservés ;
//       un conflit de modification sur la même entité est fusionnéchamp par champ
//     - tableaux de primitives (listes de noms) → fusion ensembliste :
//       les ajouts des deux côtés sont unions, les suppressions délibérées
//       sont respectées
//     - scalaires en conflit → last-write-wins local
// ============================================================

/** Marqueur pour une clé absente d'un côté (suppression). */
const ABSENT = Symbol("absent");
type Maybe<T> = T | typeof ABSENT | undefined;

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Égalité structurelle sûre : jamais de faux positif (clés dans le même ordre). */
function eq(a: Maybe<unknown>, b: Maybe<unknown>): boolean {
  if (a === ABSENT || b === ABSENT) return a === b;
  return JSON.stringify(a) === JSON.stringify(b);
}

function isIdentified(value: unknown): value is { id: string } & Record<string, unknown> {
  return isPlainObject(value) && typeof value.id === "string";
}

function indexById(items: unknown[]): Map<string, Record<string, unknown>> {
  const map = new Map<string, Record<string, unknown>>();
  for (const item of items) {
    if (isIdentified(item)) map.set(item.id, item);
  }
  return map;
}

/** Fusion de trois tableaux d'entités identifiables par `id`. */
function mergeById(base: unknown[], local: unknown[], remote: unknown[]): unknown[] {
  const baseById = indexById(base);
  const remoteById = indexById(remote);
  const result: unknown[] = [];
  const handled = new Set<string>();

  for (const item of local) {
    if (!isIdentified(item) || handled.has(item.id)) {
      result.push(item);
      continue;
    }
    const id = item.id;
    handled.add(id);
    const b = baseById.get(id);
    const r = remoteById.get(id);

    if (!b && !r) {
      result.push(item); // ajouté localement uniquement
      continue;
    }
    if (b && !r) {
      // Supprimé côté distant : on respecte la suppression s'il n'y a pas eu
      // de modification locale, sinon on conserve la modification locale.
      if (!eq(item, b)) result.push(item);
      continue;
    }
    if (!b && r) {
      // Ajouté des deux côtés avec le même id.
      result.push(eq(item, r) ? item : mergeValues(undefined, item, r));
      continue;
    }
    // Présent dans les trois versions.
    if (eq(item, b)) {
      result.push(r); // seul le distant a modifié
      continue;
    }
    if (eq(r, b)) {
      result.push(item); // seul le local a modifié
      continue;
    }
    result.push(mergeValues(b, item, r)); // modification des deux côtés : fusion
  }

  for (const item of remote) {
    if (!isIdentified(item) || handled.has(item.id)) continue;
    handled.add(item.id);
    if (!baseById.has(item.id)) result.push(item); // ajouté côté distant uniquement
    // Présent dans base mais absent du local : suppression locale délibérée, ignorée.
  }

  return result;
}

/** Fusion ensembliste de tableaux de primitives (listes de noms, etc.). */
function mergeSetLike(base: unknown[], local: unknown[], remote: unknown[]): unknown[] {
  const keyOf = (value: unknown): string =>
    typeof value === "object" && value !== null ? JSON.stringify(value) : String(value);
  const baseKeys = new Set(base.map(keyOf));
  const remoteKeys = new Set(remote.map(keyOf));
  const result: unknown[] = [];
  const seen = new Set<string>();

  for (const item of local) {
    const key = keyOf(item);
    if (seen.has(key)) continue;
    seen.add(key);
    const inBase = baseKeys.has(key);
    const inRemote = remoteKeys.has(key);
    if (inBase && !inRemote) continue; // supprimé côté distant → suppression respectée
    result.push(item);
  }
  for (const item of remote) {
    const key = keyOf(item);
    if (seen.has(key)) continue;
    seen.add(key);
    if (!baseKeys.has(key)) result.push(item); // ajouté côté distant uniquement
    // Présent dans base mais absent du local : suppression locale, ignorée.
  }
  return result;
}

function mergeArrays(base: Maybe<unknown[]>, local: unknown[], remote: unknown[]): unknown[] {
  const baseArray = Array.isArray(base) ? base : [];
  const everyIdentified = [...baseArray, ...local, ...remote].every(isIdentified);
  if (everyIdentified && (baseArray.length > 0 || local.length > 0 || remote.length > 0)) {
    return mergeById(baseArray, local, remote);
  }
  return mergeSetLike(baseArray, local, remote);
}

function mergeObjects(
  base: Maybe<Record<string, unknown>>,
  local: Record<string, unknown>,
  remote: Record<string, unknown>,
): Record<string, unknown> {
  const baseObject = isPlainObject(base) ? base : {};
  const result: Record<string, unknown> = {};
  const keys = new Set([...Object.keys(baseObject), ...Object.keys(local), ...Object.keys(remote)]);

  for (const key of keys) {
    const b: Maybe<unknown> = key in baseObject ? baseObject[key] : ABSENT;
    const l: Maybe<unknown> = key in local ? local[key] : ABSENT;
    const r: Maybe<unknown> = key in remote ? remote[key] : ABSENT;
    const merged = mergeMaybe(b, l, r);
    if (merged !== ABSENT) result[key] = merged;
  }
  return result;
}

function mergeMaybe(base: Maybe<unknown>, local: Maybe<unknown>, remote: Maybe<unknown>): Maybe<unknown> {
  if (local === ABSENT && remote === ABSENT) return ABSENT;
  if (local === ABSENT) {
    // Supprimé localement.
    if (remote === ABSENT || eq(base, remote)) return ABSENT;
    return remote; // supprimé localement mais modifié à distance → on conserve la version distante
  }
  if (remote === ABSENT) {
    // Supprimé à distance.
    if (eq(base, local)) return ABSENT;
    return local; // supprimé à distance mais modifié localement → on conserve la modif locale
  }
  return mergeValues(base === ABSENT ? undefined : base, local, remote);
}

function mergeValues(base: unknown, local: unknown, remote: unknown): unknown {
  if (eq(local, remote)) return local;
  if (eq(local, base)) return remote;
  if (eq(remote, base)) return local;

  if (isPlainObject(local) && isPlainObject(remote) && (base === undefined || isPlainObject(base))) {
    return mergeObjects(base, local, remote);
  }
  if (Array.isArray(local) && Array.isArray(remote) && (base === undefined || Array.isArray(base))) {
    return mergeArrays(base, local, remote);
  }
  // Conflit scalaire : last-write-wins local.
  return local;
}

/**
 * Fusionne l'état local avec l'état distant à partir de la base commune.
 * Les deux entrées sont normalisées au même format WeekendData avant l'appel.
 */
export function threeWayMerge<T>(base: T, local: T, remote: T): T {
  return mergeValues(base, local, remote) as T;
}
