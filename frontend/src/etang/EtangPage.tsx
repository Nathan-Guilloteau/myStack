// ============================================================
// frontend/src/etang/EtangPage.tsx — Page racine du jeu « L'étang des
// princesses », montée sur la route /étang-des-princesses (voir main.tsx).
//
// Flux :
//   pas de partie      → création par l'admin (AdminSetup, token admin)
//   partie en lobby    → JoinScreen (nom seul, profil localStorage) puis Lobby
//   partie lancée      → onglets « Ma partie » (PlayerHome) et, pour l'admin,
//                        « Admin » (AdminGame, sans aucun rôle visible)
//   partie terminée    → EndScreen
// ============================================================

import { useEffect, useState } from "react";

import { AdminGame } from "./AdminGame";
import { AdminSetup } from "./AdminSetup";
import { EndScreen } from "./EndScreen";
import { JoinScreen } from "./JoinScreen";
import { Lobby } from "./Lobby";
import { PlayerHome } from "./PlayerHome";
import { clearProfile, getProfile, setProfile as persistProfile, type EtangProfile } from "./profile";
import { useEtang } from "./useEtang";

export default function EtangPage() {
  const [profile, setProfile] = useState<EtangProfile | null>(() => getProfile());
  const { state, error, reload } = useEtang(profile);
  // null = l'admin n'a pas encore créé la partie → écran de création
  const [wantCreate, setWantCreate] = useState(false);
  const [tab, setTab] = useState<"play" | "admin">("play");

  const game = state?.game ?? null;
  const isAdmin = state?.isAdmin ?? false;

  function handleJoined(p: EtangProfile) {
    setProfile(p);
    reload();
  }

  // Si la partie a été recréée (nouvel id), le profil local appartient à
  // l'ancienne partie : on le « reboote » automatiquement → écran de rejointe.
  // Sinon on mémorise le gameId dans le profil pour les prochains lancements.
  useEffect(() => {
    if (!state?.game || !profile) return;
    if (profile.gameId && profile.gameId !== state.game.id) {
      clearProfile();
      setProfile(null);
      return;
    }
    if (!profile.gameId) {
      const updated = { ...profile, gameId: state.game.id };
      persistProfile(updated);
      setProfile(updated);
    }
  }, [state?.game, profile]);

  let content: React.ReactNode;

  if (!game || wantCreate) {
    // Pas encore de partie, ou demande explicite de (re)créer par l'admin.
    if (wantCreate || profile?.adminToken || !profile) {
      content = (
        <AdminSetup
          adminName={profile?.name ?? ""}
          adminToken={profile?.adminToken ?? null}
          onCreated={(p) => {
            setProfile(p);
            setWantCreate(false);
            reload();
          }}
        />
      );
    } else {
      content = (
        <div className="etang-card p-6 text-center">
          <div className="text-5xl" aria-hidden="true">🌊</div>
          <h1 className="etang-title mt-3 text-2xl">Aucune partie pour l'instant</h1>
          <p className="mt-2 text-sm font-semibold" style={{ color: "var(--pond-muted)" }}>
            Demande le lien à l'admin : la partie se crée depuis cet écran, puis chacun rejoint avec son nom.
          </p>
          <button className="etang-btn etang-btn-ghost mt-4" onClick={() => setWantCreate(true)}>
            🛠️ Je suis l'admin — créer la partie
          </button>
        </div>
      );
    }
  } else if (game.phase === "lobby") {
    if (!state?.you) {
      // Partie en lobby mais profil inconnu du serveur → (re)inscription.
      content = (
        <div className="flex flex-col gap-3">
          <JoinScreen
            initialName={profile?.name ?? ""}
            playerId={profile?.playerId ?? null}
            adminToken={profile?.adminToken ?? null}
            onJoined={handleJoined}
          />
          <button type="button" className="etang-btn etang-btn-ghost" onClick={() => setWantCreate(true)}>
            🛠️ Je suis l'admin — créer / réinitialiser la partie
          </button>
        </div>
      );
    } else {
      content = (
        <Lobby
          state={state!}
          profile={profile!}
          onReset={() => setWantCreate(true)}
          onChanged={reload}
        />
      );
    }
  } else if (game.phase === "ended") {
    // « Nouvelle partie » (admin) : on retombe sur l'écran de création, qui
    // réinitialise la partie existante grâce au token admin stocké.
    content = wantCreate && isAdmin ? (
      <AdminSetup
        adminName={profile?.name ?? ""}
        adminToken={profile?.adminToken ?? null}
        onCreated={(p) => {
          setProfile(p);
          setWantCreate(false);
          reload();
        }}
      />
    ) : (
      <EndScreen state={state!} isAdmin={isAdmin} onReset={() => setWantCreate(true)} />
    );
  } else {
    // Partie en cours.
    if (!state?.you) {
      content = (
        <JoinScreen
          initialName={profile?.name ?? ""}
          playerId={profile?.playerId ?? null}
          adminToken={profile?.adminToken ?? null}
          onJoined={handleJoined}
        />
      );
    } else {
      content = (
        <div className="flex flex-col gap-4">
          {isAdmin && (
            <div className="etang-card-soft flex gap-2 p-2">
              <button
                className={`etang-btn flex-1 ${tab === "play" ? "etang-btn-frog" : "etang-btn-ghost"}`}
                style={{ boxShadow: "none", borderWidth: 2 }}
                onClick={() => setTab("play")}
              >
                🐸 Ma partie
              </button>
              <button
                className={`etang-btn flex-1 ${tab === "admin" ? "etang-btn-gold" : "etang-btn-ghost"}`}
                style={{ boxShadow: "none", borderWidth: 2 }}
                onClick={() => setTab("admin")}
              >
                🛠️ Admin
              </button>
            </div>
          )}
          {tab === "play" || !isAdmin ? (
            <PlayerHome state={state} profile={profile!} onChanged={reload} />
          ) : (
            <AdminGame state={state} profile={profile!} onChanged={reload} onReset={() => setWantCreate(true)} />
          )}
        </div>
      );
    }
  }

  return (
    <div className="etang-scope">
      <div className="relative z-10 mx-auto flex min-h-screen w-full max-w-3xl flex-col gap-4 px-4 py-6">
        <header className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="etang-title text-lg">🐸 {game ? game.name : "L'étang des princesses"}</span>
          </div>
          {profile && (
            <span className="etang-chip" title="Connecté avec ce profil">
              {profile.name}
            </span>
          )}
        </header>

        {error && (
          <p className="etang-card-soft p-3 text-center text-sm font-bold text-red-300">
            {error} — nouvelle tentative en cours…
          </p>
        )}

        {!state ? (
          <div className="etang-card p-6 text-center font-bold" style={{ color: "var(--pond-muted)" }}>
            Connexion à la mare… 🌊
          </div>
        ) : (
          content
        )}
      </div>
    </div>
  );
}
