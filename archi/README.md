# 🏗️ Structure C4 — Architecture myStack

Le fichier `structure-c4.dsl` décrit l'architecture de myStack avec le **modèle C4** (Context / Container / Component / Code), lisible par [Structurizr](https://structurizr.com).

## Ouvrir le schéma

### Option A — Structurizr web (gratuit)
1. Va sur https://structurizr.com
2. Crée un compte (ou connecte-toi avec Google/GitHub)
3. **New workspace** → **Import** → colle le contenu de `structure-c4.dsl`
4. Les 4 vues apparaissent : Context, Containers, API components, Frontend components

### Option B — Structurizr desktop
Télécharge l'app sur https://structurizr.com/help/desktop → ouvre `structure-c4.dsl`.

### Option C — Self-hosted (100% interne, recommandé pour la MAIF)
```bash
docker run -it --rm -p 8080:8080 -v $(pwd)/archi:/usr/local/structurizr structurizr/onpremises
```
→ ouvre http://localhost:8080, upload le DSL. Aucune donnée ne sort.

## Exporter / imprimer
Dans Structurizr : chaque vue → **Export** → PNG / SVG / PDF → impression A3/A0 pour les murs.

## Mettre à jour
Édite `structure-c4.dsl` dans le repo → commit → la PR montre le diff du schéma, reviewable comme du code.

## 🤖 Brancher Structurizr en MCP (pour les agents IA comme Vibe)

Structurizr expose un **MCP server** officiel (gratuit, open source) :

- **Instance publique** : `https://mcp.structurizr.com/mcp` — déjà configuré dans `~/.vibe/config.toml` (`[[mcp_servers]] name = "structurizr"`). Outils dispo : valider/parser/inspecter le DSL, exporter en Mermaid/PlantUML.
- **Self-hosted (recommandé MAIF, zéro fuite)** :
  ```bash
  docker pull structurizr/mcp
  docker run -it --rm -p 3000:3000 structurizr/mcp -dsl -mermaid -plantuml -server-create -server-read -server-update
  ```
  puis dans `~/.vibe/config.toml` remplacer l'url par `http://localhost:3000/mcp`.

Avec le MCP branché, un agent peut lire/modifier/valider le DSL directement, et pousser le workspace sur un serveur Structurizr interne (outils `-server-*`).
