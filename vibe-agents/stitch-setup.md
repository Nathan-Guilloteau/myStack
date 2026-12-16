# Configuration de Google Stitch (myStack)

Décision : [ADR-001](../archi/ADR-001-miro-wireframes-stitch-haute-fidelite.md) — Miro pour les
wireframes, **Stitch pour les maquettes haute fidélité**.

## 1. Accès web (gratuit)

1. Va sur https://stitch.withgoogle.com → connecte-toi avec ton **compte Google** (18+, aucune
   carte bancaire requise).
2. Crée un projet **« myStack »**.
3. Génère ta **clé API** : réglages Stitch → section API/MCP.
4. Limites (déc. 2026) : **400 crédits « design » + 15 crédits « redesign » par jour et par
   compte Google**, reset à **00:00 UTC**. Toujours gratuit, aucun tier payant lancé
   (payant prévu courant T4 2026 mais rien d'officiel) — à re-vérifier régulièrement.
   1 écran généré = 1 crédit design ; lecture seule (list/get) = 0 crédit.

## 2. Brancher Stitch à Vibe (MCP, pour que les agents puissent l'utiliser)

La config est déjà en place dans `~/.vibe/config.toml` :

```toml
[[mcp_servers]]
name = "stitch"
transport = "streamable-http"
url = "https://stitch.googleapis.com/mcp"

[mcp_servers.headers]
X-Goog-Api-Key = "${STITCH_API_KEY}"
```

Il reste à définir la variable d'environnement (jamais en clair dans un fichier versionné) :

```powershell
# dans ton profil PowerShell (persistant) :
[Environment]::SetEnvironmentVariable("STITCH_API_KEY", "<ta-cle>", "User")
# ou dans le .env local du projet (gitignoré) : STITCH_API_KEY=<ta-cle>
```

Puis redémarre Vibe pour charger le serveur MCP. Test : demande à un agent
« liste les projets Stitch » — il doit voir le projet « myStack ».

### ⚠️ Piège V1 vs V2 (découvert le 16/12/2026)

Stitch expose **deux endpoints MCP** :

| Endpoint | Type de projets gérés | Outils principaux |
|---|---|---|
| `https://stitch.googleapis.com/mcp` (V1, serveur `stitch`) | `PROJECT_DESIGN` (créés via API/MCP) | `list_projects`, `generate_screen_from_text`, `list_screens`… |
| `https://stitch.googleapis.com/mcp/v2` (V2, serveur `stitch-v2`) | `DESIGN_V2` (**créés sur stitch.withgoogle.com**) | `project_list`, `conversation_send_message`, `canvas_list`, `file_list`, `file_render`… |

**Un projet créé dans l'UI web (`DESIGN_V2`) refuse toute génération via le endpoint V1**
(`generate_screen_from_text` → `Precondition check failed`), alors que les lectures et
`update_project` passent — trompeur. **Solution : utiliser le endpoint V2** pour tout projet
créé sur le site. Les deux serveurs sont déclarés dans `~/.vibe/config.toml`.

Générer un écran dans un projet web via V2 (JSON-RPC) :

```json
{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"conversation_send_message",
 "arguments":{"projectId":"<idProjet>","text":"<prompt en anglais>","waitForCompletion":false}}}
```

Puis poller `conversation_list` / `canvas_list` (le rendu apparaît dans
`screens/<slug>/<Nom>.html` et sur https://stitch.withgoogle.com/projects/<idProjet>).

## 3. Utilisation

- **Web** : prompt texte → Stitch génère les écrans → export **Figma** (affinage) ou **HTML/CSS**
  (base de code pour Davy).
- **Via agent (MCP)** : lister les projets, lire les écrans, demander des variations/édition
  par prompt. Les appels API consomment le même pool de crédits que l'usage manuel.

## 3.5 Décisions design validées (16/12/2026, Nathan)

- **Dark mode par défaut** : activation selon `prefers-color-scheme` (préférence système),
  avec toggle manuel possible (persistance `localStorage` côté front).
- **Teinte indigo dark validée** : `#818CF8` (Stitch l'a éclaircie vs `#6366F1` light pour
  garantir le contraste WCAG-AA en dark).

## 4. Flux retenu (ADR-001)

**Miro (wireframe) → Stitch (haute fidélité) → Figma ou HTML → code (Davy)**

Les maquettes A/B/C existantes (Miro + plugin Figma + `frontend/src/Maquettes.tsx`) restent la
référence pour le choix de direction.
