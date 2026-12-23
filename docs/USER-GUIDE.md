# 👋 Bienvenue sur myStack

myStack est une petite application de gestion d'items : vous pouvez **voir, ajouter, modifier et supprimer** vos items.

> Ce guide est destiné aux visiteurs/utilisateurs. La doc technique (API, code) est dans [API.md](./API.md) et [STRUCTURE.md](./STRUCTURE.md).

## 🚀 Utiliser l'application

0. **Se connecter** — choisissez votre profil (Nathan ou Mélanie) puis saisissez votre **code secret à 4 chiffres** sur le pavé numérique. La connexion est automatique dès le 4ème chiffre. En cas de code incorrect, les points deviennent rouges et vous pouvez réessayer.
1. **Voir vos items** — la liste s'affiche après connexion (cartes sur mobile, tableau sur ordinateur)
2. **Rechercher** — utilisez la barre de recherche pour filtrer par nom ou catégorie
3. **Ajouter** — cliquez sur le bouton **« + Ajouter »**, remplissez le nom (obligatoire) et la description (optionnel)
4. **Modifier / Supprimer** — ouvrez un item (clic) puis utilisez les actions proposées
5. **Changer de thème** — icône ☀️/🌙 en haut à droite (clair/sombre, sombre par défaut)
6. **Se déconnecter** — icône 🚪 discrète en haut à droite, à côté du thème : vous revenez à l'écran de connexion

> **Session** : votre connexion est mémorisée sur l'appareil (token de session, valable 7 jours). Rechargez la page, vous restez connecté. La déconnexion ferme la session côté serveur.

## 💾 Où sont vos données ?

Vos items sont stockés dans une base **PostgreSQL** hébergée sur Supabase, et servis par une API sécurisée (Railway). Rien n'est stocké dans votre navigateur : rechargez la page, vos items sont toujours là.

## ❓ Un problème ?

- L'application affiche une erreur → le bandeau d'erreur propose **Réessayer**
- Le site ne répond pas → vérifiez votre connexion, ou consultez le statut en haut de cette page (icône 📚 = doc)

## 🔧 Pour les développeurs

- [API.md](./API.md) — endpoints REST (Swagger aussi disponible sur `/api-docs` côté API)
- [STRUCTURE.md](./STRUCTURE.md) — arborescence du code
- Dépôt : https://github.com/Nathan-Guilloteau/myStack
