// ============================================================
// frontend/src/etang/Regles.tsx — Vue « Les règles » : récapitulatif clair
// des règles de la partie en cours (valeurs issues de la config choisie à
// la création).
//
// Vocabulaire du jeu :
//  - princesse = joueuse tirée au lancement ;
//  - prince = grenouille transformée par embrassade ;
//  - déchue = princesse ou prince désigné(e) à l'assemblée.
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
  const n = config.princessCount; // princesses tirées au lancement
  return (
    <div className="etang-card p-5">
      <h2 className="text-lg font-black">📖 Les règles de la mare</h2>

      <div className="mt-3 flex flex-col gap-3">
        <Section title="🌿 Le contexte">
          <p>Dans la mare, les grenouilles veillent sur la nature. Mais <strong>{n} princesses</strong>, avides et destructrices, s'infiltrent parmi elles pour polluer l'étang.</p>
          <p>Chaque round : votez pour débusquer une princesse… Mais attention, une fois par round, les princesses peuvent embrasser conjointement une grenouille pour la transformer en prince à leur service. <strong>{seuil} baisers = 1 grenouille en moins</strong>.</p>
          <p>Débusquez-les toutes avant dimanche car les princesses vont recevoir un poison qui polluera la mare entière. 💉</p>
        </Section>

        <Section title="🎯 Le but du jeu">
          <p>Au lancement, <strong>{n} princesse{n > 1 ? "s" : ""}</strong> se cachent parmi les joueurs. Tout le monde prétend être une grenouille : personne ne connaît le rôle des autres.</p>
          <p>Chaque grenouille embrassée par le camp royal devient un <strong>prince</strong>.</p>
          <p><strong>Les grenouilles gagnent</strong> si les <strong>{n} princesses du lancement sont toutes débusquées</strong> : la partie s'arrête immédiatement, même s'il reste des princes en jeu.</p>
          <p><strong>Le camp royal (princesses + princes) gagne</strong> si à la fin de la partie au moins une princesse n'a pas été débusquée. En effet un vaccin arrive dimanche en début d'après-midi et les princesses survivantes pourront le diffuser dans la marre et transformer toutes les grenouilles en princes ! 💉</p>
        </Section>

        <Section title="🔁 Le déroulement">
          <p>La partie avance en <strong>rounds</strong> (durée fixée par l'admin : {config.roundDurationMinutes} min par round ici), jusqu'à la fin du round <strong>{config.maxRounds}</strong> au plus tard.</p>
          <p>À chaque round, chaque joueur fait <strong>deux choix</strong> : un vote à l'assemblée, et éventuellement une embrassade s'il est princesse.</p>
        </Section>

        <Section title="🗳️ Le vote à l'assemblée">
          <p>Chaque joueur désigne <strong>un autre joueur</strong> (jamais soi-même). Celui qui récolte le plus de voix est « désigné » par l'assemblée.</p>
          <p>En cas d'égalité, le <strong>Destin de la nature</strong> tranche au hasard parmi les ex-aequo.</p>
          <p>Tout le monde vote, y compris princesses et princes — même s'ils peuvent trahir leur camp.</p>
        </Section>

        <Section title="💋 L'embrassade (réservée aux princesses du lancement)">
          <p>Une <strong>princesse active</strong> peut embrasser un joueur au lieu de voter normalement. Son vote d'assemblée est alors <strong>affiché mais non comptabilisé</strong>. Un prince ne peut jamais embrasser.</p>
          <p>On ne peut embrasser qu'une <strong>grenouille pure</strong> : jamais une princesse, un prince, une déchue, ni une grenouille immunisée.</p>
          <p>Quand <strong>{seuil} princesses embrassent la même cible</strong> dans un round, cette cible devient un <strong>prince</strong>. La transformation lève toute immunité antérieure (un prince n'est pas immunisé).</p>
          <p><strong>Règle d'équipe :</strong> au moins <strong>{seuil} princesses actives</strong> doivent choisir « embrasser » au même round, sinon <strong>aucun</strong> vote du camp royal n'est comptabilisé ce round (ni assemblée, ni embrassade). S'il reste moins de {seuil} membres du camp royal, tous doivent viser la même cible pour transformer quelqu'un.</p>
          <p>Si une grenouille est à la fois désignée à l'assemblée et embrassée dans le même round, <strong>l'embrassade prime</strong> : elle devient prince actif et n'est pas immunisée.</p>
        </Section>

        <Section title="👑👎 Les déchues">
          <p>Si l'assemblée désigne une <strong>princesse</strong> ou un <strong>prince</strong>, il/elle devient <strong>déchu(e)</strong> : publiquement, c'est une grenouille — mais il/elle garde son cœur royal et continue d'aider secrètement le camp royal.</p>
          <p>Une déchue <strong>garde son vote</strong> à l'assemblée mais <strong>ne peut plus embrasser</strong>. Pendant <strong>{config.probationRounds} round(s)</strong> après sa déchéance, ses votes sont affichés mais non comptabilisés.</p>
          <p>Quand un <strong>prince devient déchu</strong>, son identité est <strong>révélée publiquement</strong> (résultats du round + enquête de tous).</p>
          <p><strong>Personne n'est jamais éliminé :</strong> désigner une nouvelle fois une déchue n'a aucun effet. Tout le monde reste en jeu jusqu'au bout, pour garder une chance de gagner.</p>
        </Section>

        <Section title="🛡️ L'immunité">
          <p>Si l'assemblée désigne une <strong>grenouille</strong> par erreur, son rôle de grenouille est révélé et elle devient <strong>immunisée pendant {config.immunityRounds} round(s)</strong> : elle ne peut plus être embrassée pendant ce temps.</p>
          <p>On peut toujours voter contre une immunisée, mais le vote n'a <strong>aucun effet</strong> tant qu'elle l'est (l'immunité n'est pas prolongée).</p>
        </Section>

        <Section title="📊 Les statistiques publiques">
          <p>Publiées au lancement (round 0), puis tous les <strong>{config.statsEvery} round(s)</strong> : nombre de grenouilles, princesses actives, princes actifs, déchus et immunisés. <strong>Jamais d'identités.</strong></p>
        </Section>

        <Section title="🕵️ Ce qui reste secret">
          <p>Les résultats d'un round montrent uniquement <strong>qui a voté contre qui</strong> — jamais les embrassades.</p>
          <p>« Mon enquête » est un carnet <strong>100 % privé</strong>, stocké uniquement sur ton appareil.</p>
          <p>Pour la victoire des grenouilles, seules comptent les <strong>princesses du lancement</strong> : les princes créés par embrassade ne les protègent pas.</p>
        </Section>
      </div>
    </div>
  );
}
