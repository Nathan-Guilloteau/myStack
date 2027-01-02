// ============================================================
// frontend/src/etang/Regles.tsx — Vue « Les règles » : contexte de l'histoire,
// fiches par rôle, déroulement, cas particuliers et parcours d'un joueur.
// Les valeurs affichées viennent de la config choisie à la création.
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

function RoleCard({
  icon,
  title,
  but,
  droits,
  devoirs,
}: {
  icon: string;
  title: string;
  but: React.ReactNode;
  droits: React.ReactNode;
  devoirs: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border-2 border-[var(--pond-ink)] bg-[var(--pond-card-2)] p-3">
      <p className="font-black">
        {icon} {title}
      </p>
      <ul className="mt-1 flex flex-col gap-1 text-sm font-semibold">
        <li><strong>Ton but :</strong> {but}</li>
        <li><strong>Tes droits :</strong> {droits}</li>
        <li><strong>Tes devoirs / interdictions :</strong> {devoirs}</li>
      </ul>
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
        <Section title="🌿 Contexte et but du jeu">
          <p>Dans la mare, les grenouilles veillent sur la nature. Mais <strong>{n} princesses</strong>, avides et destructrices, s'infiltrent parmi elles pour polluer l'étang. Au lancement, elles se cachent parmi les joueurs : tout le monde prétend être une grenouille, personne ne connaît le rôle des autres.</p>
          <p>Chaque round : votez pour débusquer une princesse… Mais attention, une fois par round, les princesses peuvent embrasser conjointement une grenouille pour la transformer en prince à leur service. <strong>{seuil} baisers = 1 grenouille en moins</strong>.</p>
          <p><strong>Les grenouilles gagnent</strong> si les <strong>{n} princesses du lancement sont toutes débusquées avant le dernier round</strong> (round {config.maxRounds}) : la partie s'arrête immédiatement, même s'il reste des princes en jeu.</p>
          <p><strong>Le camp royal (princesses + princes) gagne</strong> si au moins une princesse n'a pas été débusquée : un vaccin arrive dimanche en début d'après-midi et les princesses survivantes pourront le diffuser dans la mare et transformer toutes les grenouilles en princes ! 💉</p>
        </Section>

        <Section title="🃏 Les rôles — que se passe-t-il pour moi ?">
          <div className="flex flex-col gap-2">
            <RoleCard
              icon="🐸"
              title="Grenouille"
              but={<>faire débusquer les princesses par l'assemblée — victoire si toutes les princesses du lancement sont déchues avant le dernier round.</>}
              droits="voter à l'assemblée chaque round, enquêter !"
              devoirs="rester discret et ne pas te faire désigner par erreur (sinon : immunisée). Protéger la mare jusqu'à dimanche."
            />
            <RoleCard
              icon="🛡️"
              title="Grenouille immunisée"
              but="profiter de ta protection pour mener l'enquête et voter juste."
              droits="voter normalement — l'immunité ne bloque que les baisers."
              devoirs={<>tu ne peux plus être embrassée pendant {config.immunityRounds} round(s). Voter contre toi n'a aucun effet tant que tu es immunisée.</>}
            />
            <RoleCard
              icon="👑"
              title="Princesse (du lancement)"
              but="faire gagner le camp royal : au moins une princesse du lancement ne doit jamais être débusquée, pour polluer la mare dimanche."
              droits={
                config.kissesAllowed ? (
                  <>voter à l'assemblée <strong>et</strong> embrasser une grenouille pure une fois par round (ton vote d'assemblée est alors affiché mais non comptabilisé). <strong>Toutes les princesses doivent embrasser la même grenouille dans le même round</strong> pour que ça marche : la cible devient prince à votre service.</>
                ) : (
                  <>voter à l'assemblée. 🔒 <strong>Embrassades verrouillées dans cette partie</strong> : la cour royale est déjà assez nombreuse, tu ne peux plus transformer de grenouille.</>
                )
              }
              devoirs="ne te fais pas débusquer : déchue = plus d'embrassade + probation."
            />
            <RoleCard
              icon="🤴"
              title="Prince (grenouille transformée)"
              but="faire gagner le camp royal, comme les princesses."
              droits="voter à l'assemblée comme tout le monde."
              devoirs={<>tu ne peux <strong>pas</strong> embrasser. Si l'assemblée te désigne : prince déchu, identité révélée publiquement.</>}
            />
            <RoleCard
              icon="💔"
              title="Princesse déchue"
              but="continuer d'aider secrètement le camp royal malgré ta déchéance."
              droits="garder ton vote à l'assemblée."
              devoirs={<>plus jamais embrasser. Pendant {config.probationRounds} round(s), tes votes sont affichés mais non comptabilisés. Te faire re-désigner n'a aucun effet : jamais d'élimination.</>}
            />
            <RoleCard
              icon="💔"
              title="Prince déchu"
              but="idem princesse déchue — et ton identité de prince est révélée publiquement (résultats du round + enquête de tous)."
              droits="garder ton vote à l'assemblée."
              devoirs={<>plus jamais embrasser, probation de {config.probationRounds} round(s) sans comptabilisation des votes.</>}
            />
          </div>
        </Section>

        <Section title="🔀 Le parcours d'un joueur">
          <ul className="flex flex-col gap-1">
            <li>🐸 <strong>Grenouille</strong> → embrassée par toutes les princesses le même round → 🤴 <strong>Prince</strong></li>
            <li>🐸 <strong>Grenouille</strong> → désignée par erreur à l'assemblée → 🛡️ <strong>Immunisée</strong> ({config.immunityRounds} round(s))</li>
            <li>👑 <strong>Princesse</strong> → désignée à l'assemblée → 💔 <strong>Princesse déchue</strong></li>
            <li>🤴 <strong>Prince</strong> → désigné à l'assemblée → 💔 <strong>Prince déchu</strong> (révélé publiquement)</li>
          </ul>
          <p>Une déchue reste en jeu jusqu'au bout : aucun rôle n'est jamais éliminé définitivement.</p>
        </Section>

        <Section title="🔁 Le déroulement">
          <p>La partie avance en <strong>rounds</strong> (durée fixée par l'admin : {config.roundDurationMinutes} min par round ici), jusqu'au dernier round <strong>{config.maxRounds}</strong>.</p>
          <p>À chaque round, chaque joueur fait <strong>deux choix</strong> : un vote à l'assemblée, et éventuellement une embrassade s'il est princesse.</p>
        </Section>

        <Section title="🗳️ Le vote à l'assemblée">
          <p>Chaque joueur désigne <strong>un autre joueur</strong> (jamais soi-même). Celui qui récolte le plus de voix est « désigné » par l'assemblée.</p>
          <p>Tout le monde vote, y compris princesses et princes — même s'ils peuvent trahir leur camp.</p>
        </Section>

        <Section title="💋 L'embrassade (réservée aux princesses du lancement)">
          {!config.kissesAllowed && (
            <p>🔒 <strong>Dans cette partie, les embrassades sont verrouillées</strong> : la cour royale (princesses, princes et déchus) est déjà assez nombreuse pour influencer l'assemblée. Aucune grenouille ne peut plus être transformée en prince.</p>
          )}
          <p>Une <strong>princesse active</strong> peut embrasser une grenouille pure au lieu de voter normalement. Un prince ne peut jamais embrasser.</p>
          <p>On ne peut embrasser qu'une <strong>grenouille pure</strong> : jamais une princesse, un prince, une déchue, ni une grenouille immunisée.</p>
          <p><strong>Toutes les princesses doivent viser la même grenouille le même round</strong> pour la transformer en prince.</p>
          <p><strong>Une grenouille immunisée ne peut pas être embrassée</strong> pendant toute la durée de son immunité ({config.immunityRounds} round(s)) : la transformation ne s'applique jamais à une grenouille immunisée.</p>
        </Section>

        <Section title="👑👎 Les déchues">
          <p>Si l'assemblée désigne une <strong>princesse</strong> ou un <strong>prince</strong>, il/elle devient <strong>déchu(e)</strong> : publiquement, c'est une grenouille — mais il/elle garde son cœur royal et continue d'aider secrètement le camp royal.</p>
          <p>Une déchue <strong>garde son vote</strong> mais <strong>ne peut plus embrasser</strong>. Pendant <strong>{config.probationRounds} round(s)</strong>, ses votes sont affichés mais non comptabilisés.</p>
          <p>Quand un <strong>prince devient déchu</strong>, son identité est <strong>révélée publiquement</strong>.</p>
        </Section>

        <Section title="🛡️ L'immunité">
          <p>Si l'assemblée désigne une <strong>grenouille</strong> par erreur, son rôle est révélé et elle devient <strong>immunisée pendant {config.immunityRounds} round(s)</strong> : plus personne ne peut l'embrasser pendant ce temps.</p>
        </Section>

        <Section title="📊 Les statistiques publiques">
          <p>Publiées au lancement (round 0), puis tous les <strong>{config.statsEvery} round(s)</strong> : nombre de grenouilles, princesses actives, princes actifs, déchus et immunisés. <strong>Jamais d'identités.</strong></p>
        </Section>

        <Section title="🕵️ Ce qui reste secret">
          <p>Les résultats d'un round montrent uniquement <strong>qui a voté contre qui</strong> — jamais les embrassades.</p>
          <p>« Mon enquête » est un carnet <strong>100 % privé</strong>, stocké uniquement sur ton appareil.</p>
          <p>Pour la victoire des grenouilles, seules comptent les <strong>princesses du lancement</strong> : les princes créés par embrassade ne les protègent pas.</p>
        </Section>

        <Section title="⚠️ Cas particuliers">
          <p>Ex-aequo à l'assemblée → le <strong>Destin de la nature</strong> tranche au hasard parmi les égalités.</p>
          <p>Si une grenouille est désignée ET embrassée dans le même round, <strong>l'embrassade prime</strong> : elle devient prince actif et n'est pas immunisée.</p>
          <p>Embrasser un joueur immunisé : interdit. Voter contre un immunisé : autorisé, mais sans effet. On ne peut pas voter contre soi-même.</p>
        </Section>
      </div>
    </div>
  );
}
