# 🎨 myStack Maquettes Generator — Plugin Figma

Plugin Figma qui génère automatiquement les 3 propositions de maquettes dans ton fichier **myStack**.

## 📦 Installation (une seule fois)

1. Ouvre ton fichier Figma : https://www.figma.com/design/8eMkMwxTXTTntnofrWiRcZ/myStack
2. Menu **Figma** (en haut à gauche) → **Plugins** → **Development** → **Import plugin from manifest...**
3. Sélectionne le fichier `manifest.json` dans ce dossier :
   ```
   vibe-agents/figma-maquettes/manifest.json
   ```
4. Le plugin "myStack Maquettes Generator" apparaît dans **Plugins** → **Development**

## ▶️ Utilisation

1. Ouvre le plugin : **Plugins** → **Development** → **myStack Maquettes Generator**
2. Coche les maquettes à générer (A / B / C)
3. Clique **✨ Générer les maquettes**
4. Les 3 frames apparaissent dans la page courante de ton fichier myStack

## 🧩 Ce qui est généré

| Maquette | Description |
|---|---|
| **A — Dashboard sidebar** | Sidebar 240px + stats + liste de cards |
| **B — Vue centrée** | Hero + formulaire central + grille 3 colonnes |
| **C — Kanban board** | 3 colonnes (À faire / En cours / Terminé) avec cards |

Couleurs = design tokens shadcn/ui (light theme), police Inter.
