// ============================================================
// frontend/src/etang/AdminSetup.tsx — Création de la partie (admin).
//
// Formulaire de paramétrage complet : composition + toutes les valeurs
// de règles (seuil d'embrassade, immunité, probation, stats, durée des
// rounds). À la création, l'admin reçoit un token admin (persisté en
// localStorage) : une fois la partie lancée, il n'aura plus accès aux rôles.
// ============================================================

import { useState } from "react";

import { createGame } from "./api";
import { setProfile, type EtangProfile } from "./profile";
import type { EtangConfig } from "./types";

const DEFAULTS: EtangConfig = {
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

interface Props {
  adminName: string;
  adminToken: string | null; // non null = réinitialisation d'une partie existante
  onCreated: (profile: EtangProfile) => void;
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1 text-sm font-bold">
      <span>{label}</span>
      {children}
    </label>
  );
}

export function AdminSetup({ adminName, adminToken, onCreated }: Props) {
  const [name, setName] = useState(adminName);
  const [gameName, setGameName] = useState("");
  // Token saisi manuellement : permet de réinitialiser une partie existante
  // même si le token stocké localement est périmé.
  const [tokenInput, setTokenInput] = useState("");
  const [config, setConfig] = useState<EtangConfig>(DEFAULTS);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const effectiveToken = adminToken ?? (tokenInput.trim() || null);

  function setNum(key: keyof EtangConfig) {
    return (e: React.ChangeEvent<HTMLInputElement>) => {
      const v = Number(e.target.value);
      setConfig((c) => ({ ...c, [key]: Number.isFinite(v) ? v : c[key] }));
    };
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await createGame(name.trim(), gameName.trim(), config, effectiveToken);
      const profile: EtangProfile = { playerId: res.playerId, name: res.name, adminToken: res.adminToken };
      setProfile(profile);
      onCreated(profile);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Création impossible");
    } finally {
      setBusy(false);
    }
  }

  const numInput = (key: Exclude<keyof EtangConfig, "kissesAllowed">, min: number, max: number) => (
    <input
      type="number"
      className="etang-input"
      value={config[key]}
      min={min}
      max={max}
      onChange={setNum(key)}
    />
  );

  return (
    <div className="etang-card p-6 sm:p-8">
      <h1 className="etang-title text-2xl sm:text-3xl">🛠️ Créer la partie</h1>
      <p className="mt-2 text-sm font-semibold" style={{ color: "var(--pond-muted)" }}>
        {effectiveToken
          ? "Réinitialise la partie en cours (les joueurs devront se réinscrire)."
          : "Tu seras l'admin de la partie : une fois lancée, tu ne verras plus aucun rôle."}
      </p>

      <form onSubmit={submit} className="mt-5 flex flex-col gap-4">
        <Field label="Nom de la partie">
          <input className="etang-input" value={gameName} maxLength={60} onChange={(e) => setGameName(e.target.value)} placeholder="ex. Week-end des copains 🌊" />
        </Field>

        <Field label="Ton nom (admin + joueur)">
          <input className="etang-input" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} placeholder="ex. Nathan" />
        </Field>

        {!adminToken && (
          <Field label="Token admin (uniquement pour réinitialiser une partie existante)">
            <input
              className="etang-input"
              value={tokenInput}
              maxLength={64}
              onChange={(e) => setTokenInput(e.target.value)}
              placeholder="colle ici le token admin reçu à la création"
            />
          </Field>
        )}

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <Field label="Joueurs visés">{numInput("totalPlayers", 4, 60)}</Field>
          <Field label="Princesses">{numInput("princessCount", 1, 20)}</Field>
          <Field label="Durée d'un round (min)">{numInput("roundDurationMinutes", 5, 10080)}</Field>
          <Field label="Rounds max">{numInput("maxRounds", 1, 100)}</Field>
          <Field label="Seuil d'embrassade">{numInput("kissThreshold", 1, 20)}</Field>
          <Field label="Immunité (rounds)">{numInput("immunityRounds", 0, 30)}</Field>
          <Field label="Probation déchue (rounds)">{numInput("probationRounds", 0, 30)}</Field>
          <Field label="Stats tous les N rounds">{numInput("statsEvery", 1, 10)}</Field>
        </div>

        <p className="text-xs font-semibold" style={{ color: "var(--pond-muted)" }}>
          Règles : partie en {config.maxRounds} rounds max ; {config.kissThreshold} princesses sur la même cible pour transformer une grenouille ;
          une grenouille désignée par erreur est immunisée {config.immunityRounds} rounds ;
          une princesse démasquée devient princesse déchue (probation {config.probationRounds} rounds) ;
          ex-aequo à l'assemblée → Destin de la nature (aléatoire) ; stats publiques tous les {config.statsEvery} round(s).
        </p>

        {error && <p className="text-sm font-bold text-red-300">{error}</p>}
        <button type="submit" className="etang-btn etang-btn-gold" disabled={busy || !name.trim()}>
          {busy ? "…" : effectiveToken ? "Réinitialiser la partie" : "Créer la partie 🎮"}
        </button>
      </form>
    </div>
  );
}
