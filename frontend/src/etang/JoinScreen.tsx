// ============================================================
// frontend/src/etang/JoinScreen.tsx — Rejoindre la partie avec son nom.
// Le profil (playerId) est persisté en localStorage : à la reconnexion,
// plus besoin de ressaisir son nom.
// ============================================================

import { useState } from "react";

import { joinGame } from "./api";
import { setProfile, type EtangProfile } from "./profile";

interface Props {
  initialName: string;
  playerId: string | null; // playerId du profil local (reconnexion)
  adminToken: string | null;
  onJoined: (profile: EtangProfile) => void;
}

export function JoinScreen({ initialName, playerId, adminToken, onJoined }: Props) {
  const [name, setName] = useState(initialName);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    setBusy(true);
    setError(null);
    try {
      const res = await joinGame(trimmed, playerId);
      // On conserve un éventuel token admin existant (l'admin peut aussi rejoindre
      // sa propre partie ; son token reste valable tant que la partie existe).
      const profile: EtangProfile = { playerId: res.playerId, name: res.name, adminToken };
      setProfile(profile);
      onJoined(profile);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Impossible de rejoindre");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="etang-card p-6 sm:p-8">
      <div className="text-center">
        <div className="text-6xl" aria-hidden="true">🐸</div>
        <h1 className="etang-title mt-3 text-3xl sm:text-4xl">L'étang des princesses</h1>
        <p className="mt-2 text-sm font-semibold" style={{ color: "var(--pond-muted)" }}>
          12 grenouilles contre 3 princesses. Personne ne connaît le rôle des autres…
        </p>
      </div>

      {playerId && (
        <p className="etang-chip mt-5 w-full justify-center" style={{ background: "var(--frog)", color: "var(--pond-ink)" }}>
          Connecté en tant que <strong>{initialName}</strong>
        </p>
      )}

      <form onSubmit={submit} className="mt-5 flex flex-col gap-3">
        <label className="text-sm font-bold" htmlFor="etang-name">Ton nom de mare</label>
        <input
          id="etang-name"
          className="etang-input"
          placeholder="ex. Nathan"
          value={name}
          maxLength={40}
          onChange={(e) => setName(e.target.value)}
          autoComplete="off"
        />
        {error && <p className="text-sm font-bold text-red-300">{error}</p>}
        <button type="submit" className="etang-btn etang-btn-frog mt-1" disabled={busy || !name.trim()}>
          {busy ? "…" : playerId ? "Jouer" : "Rejoindre la mare 🌊"}
        </button>
      </form>
    </div>
  );
}
