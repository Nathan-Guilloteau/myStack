# Configuration de Google Stitch (myStack)

Décision : [ADR-001](../archi/ADR-001-miro-wireframes-stitch-haute-fidelite.md) — Miro pour les
wireframes, **Stitch pour les maquettes haute fidélité**.

## 1. Accès web (gratuit)

1. Va sur https://stitch.withgoogle.com → connecte-toi avec ton **compte Google** (18+, aucune
   carte bancaire requise).
2. Crée un projet **« myStack »**.
3. Génère ta **clé API** : réglages Stitch → section API/MCP.
4. Limites : environ **400 crédits/jour** par compte Google, reset à minuit UTC. Gratuit en
   décembre 2026, aucun tier payant annoncé — à re-vérifier régulièrement.

## 2. Brancher Stitch à Vibe (MCP, pour que les agents puissent l'utiliser)

La config est déjà en place dans `~/.vibe/config.toml` :

```toml
[[mcp_servers]]
name = "stitch"
transport = "streamable-http"
url = "https://stitch.googleapis.com/mcp"

[mcp_servers.headers]
Authorization = "Bearer ${STITCH_API_KEY}"
```

Il reste à définir la variable d'environnement (jamais en clair dans un fichier versionné) :

```powershell
# dans ton profil PowerShell (persistant) :
[Environment]::SetEnvironmentVariable("STITCH_API_KEY", "<ta-cle>", "User")
# ou dans le .env local du projet (gitignoré) : STITCH_API_KEY=<ta-cle>
```

Puis redémarre Vibe pour charger le serveur MCP. Test : demande à un agent
« liste les projets Stitch » — il doit voir le projet « myStack ».

## 3. Utilisation

- **Web** : prompt texte → Stitch génère les écrans → export **Figma** (affinage) ou **HTML/CSS**
  (base de code pour Davy).
- **Via agent (MCP)** : lister les projets, lire les écrans, demander des variations/édition
  par prompt. Les appels API consomment le même pool de crédits que l'usage manuel.

## 4. Flux retenu (ADR-001)

**Miro (wireframe) → Stitch (haute fidélité) → Figma ou HTML → code (Davy)**

Les maquettes A/B/C existantes (Miro + plugin Figma + `frontend/src/Maquettes.tsx`) restent la
référence pour le choix de direction.
