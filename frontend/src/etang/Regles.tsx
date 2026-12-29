// ============================================================
// frontend/src/etang/Regles.tsx — Vue « Les règles » : récapitulatif direct
// des règles de la partie en cours (valeurs issues de la config choisie à la
// création) + cas particuliers.
//
// Vocabulaire du jeu :
//  - princesse = joyeuse tirée au lancement ;
//  - prince = grenouille transformée par embrassade ;
//  - déchue = princesse ou prince désignée à l'assemblée (grenouille au cœur royal).
// ============================================================

import type { EtangConfig } from "./types";

interface Props {
  config: EtangConfig;
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="etang-card-soft p-4">
      <h3 className="font-black">{title}</h3>
      <div className="mt-1 flex flex-col gap-1 text-sm font-semibold">{children}</div>
    </div>
  );
}

export function ReglesView({ config }: Props) {
  const seuil = config.kissThreshold;
  const n = config.princessCount; // nombre de princesses du lancement
  return (
    <div className="etang-card p-5">
      <h2 className="text-lg font-black">📖 Les règles de la mare</h2>

      <div className="mt-3 flex flex-col gap-3">
        <Section title="🎯 Le but">
          <p>Au lancement, <strong>{n} princesses</strong> sont cachées parmi les joueurs. Toute grenouille embrassée par assez du camp royal devient un <strong>prince</strong>.</p>
          <p>Les <strong>grenouilles</strong> gagnent si les <strong>{n} princesses</strong> sont <strong>toutes débusquées</strong> — même si des princes existent encore. Fin immédiate de la partie.</p>
          <p>Sinon, à la fin de la partie, <strong>les princesses et les princes gagnent ensemble</strong> (le vaccin arrive dans 3 jours…).</p>
          <p>Personne ne connaît le rôle des autres : tout le monde se fait passer pour une grenouille.</p>
        </Section>

        <Section title="🔁 Les rounds">
          <p>La partie se joue en rounds (durée et horaires fixés par l'admin, ex. {config.roundDurationMinutes} min). On ne joue pas la nuit.</p>
          <p>La partie se termine au plus tard à la fin du round <strong>{config.maxRounds}</strong> (ou immédiatement si toutes les princesses du lancement sont déchues).</p>
          <p>À chaque round, chaque joueur vote une fois à l'assemblée.</p>
        </Section>

        <Section title="🗳️ L'assemblée (tous les joueurs)">
          <p>Vote à la majorité contre un joueur. Celui qui a le plus de voix est désigné.</p>
          <p>Les princesses et les princes votent aussi — comme si elles/ils étaient des grenouilles (elles/ils peuvent trahir, mais c'est mal joué).</p>
        </Section>

        <Section title="💋 L'embrassade (princesses du lancement uniquement)">
          <p>Une <strong>princesse</strong> peut décider d'<strong>embrasser</strong> un joueur au lieu de simplement voter : son vote d'assemblée est alors affiché mais <strong>non comptabilisé</strong>. <strong>Un prince ne peut pas embrasser.</strong></p>
          <p>On ne peut embrasser que des <strong>grenouilles pures</strong> (jamais une princesse, un prince ou une déchue, ni une immunisée).</p>
          <p><strong>{seuil} princesses sur la même cible</strong> → cette cible devient un <strong>prince</strong>.</p>
          <p>Règle d'équipe : au moins <strong>{seuil} princesses actives</strong> doivent voter « embrasser » à chaque round, sinon <strong>aucun</strong> vote du camp royal n'est comptabilisé (ni assemblée, ni embrassade).</p>
          <p>Un prince n'est <strong>pas immunisé</strong> par sa transformation (elle lève toute immunité antérieure).</p>
        </Section>

        <Section title="🐸👑 Les déchues (princesses & princes)">
          <p>Si l'assemblée désigne une <strong>princesse</strong> ou un <strong>prince</strong>, il/elle devient <strong>déchu(e)</strong> : publiquement c'est une grenouille, mais il/elle garde son <strong>cœur de princesse</strong> ou <strong>cœur de prince</strong> et continue d'aider secrètement le camp royal.</p>
          <p>Il/elle garde son vote d'assemblée, mais <strong>ne peut plus embrasser</strong>. Pendant <strong>{config.probationRounds} round(s)</strong>, ses votes sont affichés mais non comptabilisés.</p>
          <p><strong>Aucune élimination définitive</strong> : si une déchue est désignée une nouvelle fois par l'assemblée, cela n'a <strong>aucun impact</strong> — elle reste dans la partie, pour que chacun garde une chance de gagner jusqu'au bout du week-end.</p>
          <p>Quand un <strong>prince devient déchu</strong>, son identité est <strong>révélée publiquement</strong> : dans les résultats du round et dans l'enquête de tous les joueurs.</p>
        </Section>

        <Section title="🛡️ L'immunité">
          <p>Si l'assemblée désigne une grenouille par erreur, son rôle de grenouille est révélé et elle est <strong>immunisée {config.immunityRounds} round(s)</strong> : <strong>elle ne peut plus être embrassée</strong>.</p>
          <p>On peut toujours voter contre elle à l'assemblée, mais ça n'a aucun effet tant qu'elle est immunisée (l'immunité n'est pas prolongée).</p>
        </Section>

        <Section title="📊 Les stats">
          <p>Publiées au lancement (round 0) puis tous les <strong>{config.statsEvery} round(s)</strong> : grenouilles, princesses actives, princes actifs, princesses déchues, princes déchus et grenouilles immunisées. Jamais d'identités.</p>
        </Section>

        <Section title="⚠️ Cas particuliers">
          <p>Ex-aequo à l'assemblée → le <strong>Destin de la nature</strong> tranche au hasard parmi les égalités.</p>
          <p>S'il reste moins de {seuil} membres du camp royal, <strong>tous</strong> doivent embrasser la même cible pour transformer quelqu'un.</p>
          <p>Si une grenouille est désignée ET embrassée dans le même round, <strong>l'embrassade prime</strong> : elle devient prince actif et n'est pas immunisée.</p>
          <p>Embrasser un joueur immunisé : interdit. Voter contre un immunisé : autorisé, mais sans effet. On ne peut pas voter contre soi-même.</p>
          <p>Les résultats d'un round ne montrent que qui a voté contre qui — jamais les embrassades.</p>
          <p>« Mon enquête » est un carnet 100 % privé (stocké sur ton appareil uniquement).</p>
          <p>Pour la victoire des grenouilles, seules les <strong>princesses du lancement</strong> comptent : les princes créés par embrassade ne les protègent pas.</p>
        </Section>
      </div>
    </div>
  );
}
