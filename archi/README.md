# 🏗️ Structure C4 — Architecture myStack

Le fichier `structure-c4.dsl` décrit l'architecture de myStack avec le **modèle C4** (Context / Container / Component / Code), lisible par [Structurizr](https://structurizr.com).

## Ouvrir le schéma

> ⚠️ **Le cloud Structurizr (structurizr.com) est en End of Life depuis le 30/09/2026** (workspaces en lecture seule depuis le 01/07/2026). Il n'y a **plus de compte ni de sign-in** sur le site : structurizr.com ne sert plus que la doc et les liens vers les outils self-hosted (les onglets Playground / Local / Server / Export vus en haut du site).

### Option A — Playground en ligne (gratuit, sans compte)
1. Va sur https://playground.structurizr.com
2. Colle le contenu de `structure-c4.dsl`
3. Les 4 vues apparaissent : Context, Containers, API components, Frontend components

### Option B — Local via Docker ou WAR (recommandé, sans compte)
La release GitHub v2026.10.26 ne fournit que le **source code** (pas de binaire). Le binaire "local" se distribue autrement :

- **Docker (le plus simple sur Windows avec Docker Desktop)** :
  ```bash
  docker pull structurizr/structurizr
  docker run -it --rm -p 8080:8080 -v "%cd%":/usr/local/structurizr structurizr/structurizr local
  ```
  (sous Git Bash : `-v $(pwd):/usr/local/structurizr`) → http://localhost:8080 → ouvrir `structure-c4.dsl`.
- **WAR + Java 21** : télécharge https://download.structurizr.com/structurizr.war puis `java -jar structurizr.war` → http://localhost:8080.
- **Compiler depuis le source** (si besoin) : Java 21 + `mvnw.cmd -DskipTests package`, voir https://docs.structurizr.com/building.

### Option C — Self-hosted (100% interne, recommandé pour la MAIF)
```bash
docker run -it --rm -p 8080:8080 -v $(pwd)/archi:/usr/local/structurizr structurizr/onpremises
```
→ ouvre http://localhost:8080, upload le DSL. Aucune donnée ne sort.

## Exporter / imprimer
Dans Structurizr : chaque vue → **Export** → PNG / SVG / PDF → impression A3/A0 pour les murs.

## Mettre à jour
Édite `structure-c4.dsl` dans le repo → commit → la PR montre le diff du schéma, reviewable comme du code.

> ⚠️ **Règle absolue (Nathan, 20/12)** : à chaque MAJ de doc d'archi (ADR, README, nouvelle brique externe type Grafana/SaaS/hébergeur), le DSL C4 est mis à jour AUSSI — toute brique externe entre au modèle (`softwareSystem` + relations + `deploymentNode` + vue `context`) — puis `export-diagrams.ps1` est relancé et les exports commités. Jamais d'ADR sans schéma à jour.

## Export automatique en fin de session (agent Archy)
À chaque fin de session, si l'architecture a changé, Archy :
1. met à jour `structure-c4.dsl` (source de vérité) ;
2. resynchronise le workspace local (recharge dans http://localhost:8080, ou copie `structure-c4.dsl` → `workspace.dsl`) ;
3. lance **`export-diagrams.ps1`** (Docker requis, rien d'autre à installer) :
   - `exports/site-html/index.html` → site interactif ouvrable sans serveur ;
   - `exports/svg/*.svg` → une vue SVG par diagramme, committée dans le repo → le lien brut GitHub du SVG affiche toujours la version à jour.

```powershell
powershell -ExecutionPolicy Bypass -File .
```

> Note : la CLI Structurizr n'exporte pas directement en SVG (rendu navigateur) — le script passe par le format DOT + Graphviz (conteneur `graphviz/graphviz`), d'où le SVG.

## 🤖 Brancher Structurizr en MCP (pour les agents IA comme Vibe)

Structurizr expose un **MCP server** officiel (gratuit, open source) :

- **Instance publique** : `https://mcp.structurizr.com/mcp` — déjà configuré dans `~/.vibe/config.toml` (`[[mcp_servers]] name = "structurizr"`). Outils dispo : valider/parser/inspecter le DSL, exporter en Mermaid/PlantUML. ⚠️ à remplacer par l'instance self-hosted ci-dessous (le cloud étant EOL).
- **Self-hosted (recommandé MAIF, zéro fuite)** :
  ```bash
  docker pull structurizr/mcp
  docker run -it --rm -p 3000:3000 structurizr/mcp -dsl -mermaid -plantuml -server-create -server-read -server-update
  ```
  puis dans `~/.vibe/config.toml` remplacer l'url par `http://localhost:3000/mcp`.

Avec le MCP branché, un agent peut lire/modifier/valider le DSL directement, et pousser le workspace sur un serveur Structurizr interne (outils `-server-*`).
