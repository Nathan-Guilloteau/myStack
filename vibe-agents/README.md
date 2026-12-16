# ðŸ¤– Vibe Agents â€” Configurations personnalisÃ©es de Nathan

Ce dossier contient les dÃ©finitions des agents Vibe personnalisÃ©s de Nathan,
versionnÃ©es sur GitHub pour Ãªtre **rÃ©utilisables dans n'importe quel projet**.

> ðŸ”— **Repo GitHub** : https://github.com/Nathan-Guilloteau/myStack/tree/main/vibe-agents

---

## ðŸ“¦ Contenu

| Fichier | Description |
|---------|-------------|
| `agents/davy.toml` | Profil du sous-agent **Davy** â€” lead dÃ©veloppeur pÃ©dagogue |
| `agents/Archy.toml` | Profil de l'agent **Archy** â€” Archytecte de l'Ã©cosystÃ¨me |
| `agents/popy.toml` | Profil de l'agent **Popy** â€” Product Owner (Miro myStack, Jira) |
| `agents/daisy.toml` | Profil de l'agent **Daisy** — UIX designer (cross-platform web+Android) |
| `prompts/Archy.md` | Prompt systÃ¨me complet d'Archy |
| `import-agents.ps1` | Script PowerShell pour importer les agents dans tout projet |
| `config-vibe-global.toml` | Sauvegarde de la config globale Vibe (`~/.vibe/config.toml`) |
| `stitch-setup.md` | Config Google Stitch (MCP V1 vs V2, crédits/jour) + décisions design validées |
| `README.md` | Ce fichier |

---

## ðŸš€ Utilisation dans un nouveau projet

### MÃ©thode rapide (recommandÃ©e)

```powershell
# 1. Cloner le repo myStack (ou juste ce dossier)
git clone https://github.com/Nathan-Guilloteau/myStack.git
cd myStack\vibe-agents

# 2. Lancer le script d'import
.\import-agents.ps1
```

### MÃ©thode manuelle

Copier les fichiers dans la config Vibe globale :

```powershell
# Agents
Copy-Item agents\davy.toml  "$env:USERPROFILE\.vibe\agents\davy.toml"
Copy-Item agents\Archy.toml "$env:USERPROFILE\.vibe\agents\Archy.toml"

# Prompts
Copy-Item prompts\Archy.md  "$env:USERPROFILE\.vibe\prompts\Archy.md"
```

### Au niveau d'un projet spÃ©cifique

```powershell
.\import-agents.ps1 -ProjectPath "C:\Chemin\Vers\MonProjet"
```

Cela crÃ©e un `.vibe/agents/` local dans le projet concernÃ©.

---

## ðŸ¤– Les agents

### Davy â€” Lead dÃ©veloppeur pÃ©dagogue
- **Type** : sous-agent (invoquÃ© par l'agent principal)
- **RÃ´le** : Ã©crit, modifie et explique le code
- **Style** : code abondamment commentÃ© **en franÃ§ais**, concepts modernes expliquÃ©s simplement
- **IdÃ©al pour** : coder une fonctionnalitÃ©, relire du code, apprendre en relisant

### Archy â€” Archytecte de l'Ã©cosystÃ¨me
- **Type** : agent sÃ©lectionnable (`vibe --agent Archy` ou `/agent Archy`)
- **RÃ´le** : cadrage, choix technologiques, documentation (ADR), cohÃ©rence d'ensemble
- **GÃ¨re** : l'environnement d'agents IA + la chaÃ®ne Miro â†’ Jira â†’ Davy
- **IdÃ©al pour** : dÃ©cider d'une Archytecture, installer/configurer des outils, documenter une dÃ©cision

### Popy â€” Product Owner ðŸ†•

### Daisy — UIX Designer 🆕
- **Type** : agent sélectionnable (`vibe --agent daisy` ou `/agent daisy`)
- **Rôle** : choix des librairies front (tableau comparatif), stratégie design, a11y, responsive, review PR front
- **Contrainte Nathan** : tout projet doit pouvoir devenir web app mobile (PWA) puis app Android (Capacitor) → éviter les librairies web-only
- **Idéal pour** : choisir MUI vs shadcn, React Hook Form, design system, refonte IHM
- **Type** : agent sÃ©lectionnable (`vibe --agent popy` ou `/agent popy`)
- **RÃ´le** : cadrage des besoins, User Story Mapping sur Miro, dÃ©coupe en stories, push Jira, dÃ©lÃ©gation Ã  Davy
- **Espace Miro** : [myStack](https://miro.com/app/dashboard/space/6utEBkyJw2qOUbtoxohI40)
- **IdÃ©al pour** : transformer une idÃ©e en backlog priorisÃ©, prÃ©parer un sprint, suivre l'avancement

---

## ðŸ”„ Mise Ã  jour

Quand un agent Ã©volue (prompt modifiÃ©, nouveau comportement) :

```powershell
# 1. Modifier le fichier dans ~/.vibe/agents/ ou ~/.vibe/prompts/
# 2. Recopier dans ce repo
Copy-Item "$env:USERPROFILE\.vibe\agents\davy.toml" "vibe-agents\agents\davy.toml" -Force

# 3. Commit + push
```

---

*DerniÃ¨re mise Ã  jour : 2026-12-16*
