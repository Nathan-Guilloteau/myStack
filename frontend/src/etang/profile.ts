// ============================================================
// frontend/src/etang/profile.ts — Profil local du joueur (localStorage).
//
// Un joueur n'a qu'un nom : à la reconnexion (même après fermeture des onglets
// ou redémarrage du téléphone), le playerId stocké ici permet de retrouver
// son profil et donc son rôle. Perdu uniquement en navigation privée, cache
// vidé ou nouvel appareil — acceptable pour un week-end (décision validée).
// ============================================================

export interface EtangProfile {
  playerId: string;
  name: string;
  adminToken: string | null; // renseigné uniquement pour l'admin créateur
  /** Partie à laquelle appartient ce profil : si elle change (nouvelle partie), le profil local est invalidé. */
  gameId?: string;
}

const KEY = "etang.profile.v1";

export function getProfile(): EtangProfile | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<EtangProfile>;
    if (!parsed.playerId || !parsed.name) return null;
    return { playerId: parsed.playerId, name: parsed.name, adminToken: parsed.adminToken ?? null, gameId: parsed.gameId };
  } catch {
    return null;
  }
}

export function setProfile(profile: EtangProfile): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(profile));
  } catch {
    // localStorage indisponible : le profil ne vivra que dans l'onglet
  }
}

export function clearProfile(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // idem
  }
}
