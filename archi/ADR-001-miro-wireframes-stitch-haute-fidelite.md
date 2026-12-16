# ADR-001 — Outils de maquettage : Miro pour les wireframes, Stitch pour la haute fidélité

- **Statut** : accepté (16/12/2026)
- **Décideur** : Nathan

## Contexte

MYS-7 (« Maquettes sur Miro — wireframes du besoin ») a produit 3 propositions de maquettes
(A Dashboard, B Centrée, C Kanban) : wireframes sur le board Miro « 🖼️ Maquettes myStack »,
frames générées dans Figma via le plugin local `vibe-agents/figma-maquettes/`, et vues
implémentées/switchables dans le frontend (`frontend/src/Maquettes.tsx`).

Il manquait un outil pour produire rapidement des maquettes **haute fidélité** (rendu réaliste,
prêt à présenter/valider) sans passer par Figma à la main.

## Options considérées

| Option | Avantages | Limites |
|---|---|---|
| Miro seul (wireframes) | rapide, collaboratif, déjà en place | basse fidélité, pas présentable tel quel |
| Figma à la main | contrôle total | lent, coûteux en temps |
| **Stitch (Google)** | génère des écrans haute fidélité en quelques secondes depuis un prompt texte ; export Figma ou HTML/CSS | outil externe (compte Google), à configurer |
| Plugin Figma local (actuel) | auto-génère A/B/C dans Figma | maquettes codées en dur, pas de génération libre |

## Décision

- **Miro reste l'outil de la partie wireframe** (réflexion rapide, USM, validation d'équipe).
- **Stitch est configuré pour la haute qualité** : maquettes réalistes générées par IA à partir
  de prompts, exportables vers Figma (affinage) ou HTML (base de code pour Davy).

## Conséquences

- Flux de maquettage : **Miro (wireframe) → Stitch (haute fidélité) → Figma/HTML → code**.
- Stitch nécessite un compte Google et une configuration (clé API / projet) — à documenter
  dans la carte d'écosystème d'Archi lors de la mise en place.
- Les 3 maquettes A/B/C existantes (Miro + Figma + `Maquettes.tsx`) restent la base de référence
  pour le choix de direction (A retenu pour le MVP : CRUD simple, 1 sprint).
- Pas d'impact sur l'hébergement des données myStack (les maquettes ne contiennent pas de
  données métier) — à réévaluer si des captures d'écran réelles y sont collées.
