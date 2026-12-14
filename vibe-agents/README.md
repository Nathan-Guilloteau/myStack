# 🤖 Vibe Agents — Configurations personnalisées de Nathan

Ce dossier contient les définitions des agents Vibe personnalisés de Nathan,
versionnées sur GitHub pour être **réutilisables dans n'importe quel projet**.

> 🔗 **Repo GitHub** : https://github.com/Nathan-Guilloteau/myStack/tree/main/vibe-agents

---

## 📦 Contenu

| Fichier | Description |
|---------|-------------|
| `agents/davy.toml` | Profil du sous-agent **Davy** — lead développeur pédagogue |
| `agents/archi.toml` | Profil de l'agent **Archi** — architecte de l'écosystème |
| `prompts/archi.md` | Prompt système complet d'Archi |
| `import-agents.ps1` | Script PowerShell pour importer les agents dans tout projet |
| `config-vibe-global.toml` | Sauvegarde de la config globale Vibe (`~/.vibe/config.toml`) |
| `README.md` | Ce fichier |

---

## 🚀 Utilisation dans un nouveau projet

### Méthode rapide (recommandée)

```powershell
# 1. Cloner le repo myStack (ou juste ce dossier)
git clone https://github.com/Nathan-Guilloteau/myStack.git
cd myStack\vibe-agents

# 2. Lancer le script d'import
.\import-agents.ps1
```

### Méthode manuelle

Copier les fichiers dans la config Vibe globale :

```powershell
# Agents
Copy-Item agents\davy.toml  "$env:USERPROFILE\.vibe\agents\davy.toml"
Copy-Item agents\archi.toml "$env:USERPROFILE\.vibe\agents\archi.toml"

# Prompts
Copy-Item prompts\archi.md  "$env:USERPROFILE\.vibe\prompts\archi.md"
```

### Au niveau d'un projet spécifique

```powershell
.\import-agents.ps1 -ProjectPath "C:\Chemin\Vers\MonProjet"
```

Cela crée un `.vibe/agents/` local dans le projet concerné.

---

## 🤖 Les agents

### Davy — Lead développeur pédagogue
- **Type** : sous-agent (invoqué par l'agent principal)
- **Rôle** : écrit, modifie et explique le code
- **Style** : code abondamment commenté **en français**, concepts modernes expliqués simplement
- **Idéal pour** : coder une fonctionnalité, relire du code, apprendre en relisant

### Archi — Architecte de l'écosystème
- **Type** : agent sélectionnable (`vibe --agent archi` ou `/agent archi`)
- **Rôle** : cadrage, choix technologiques, documentation (ADR), cohérence d'ensemble
- **Gère** : l'environnement d'agents IA + la chaîne Miro → Jira → Davy
- **Idéal pour** : décider d'une architecture, installer/configurer des outils, documenter une décision

---

## 🔄 Mise à jour

Quand un agent évolue (prompt modifié, nouveau comportement) :

```powershell
# 1. Modifier le fichier dans ~/.vibe/agents/ ou ~/.vibe/prompts/
# 2. Recopier dans ce repo
Copy-Item "$env:USERPROFILE\.vibe\agents\davy.toml" "vibe-agents\agents\davy.toml" -Force

# 3. Commit + push
```

---

*Dernière mise à jour : 2026-12-14*
