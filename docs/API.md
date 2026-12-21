# 📖 API — myStack

> Généré automatiquement depuis `openapi.json` (OpenAPI 3.0.3) — ne pas éditer à la main.

**Titre** : myStack API — 1.0.0

**Serveurs** : `http://localhost:3000` (Dev local), `https://mystack-production-1fb2f452.up.railway.app` (Production (Railway))

## Endpoints

### `GET /items`

**Liste tous les items**

Réponses : `200` — Tableau de tous les items


### `POST /items`

**Crée un item**

Réponses : `201` — Item créé · `400` — Champ 'name' obligatoire manquant


### `GET /items/{id}`

**Détail d'un item**

Réponses : `200` — L'item demandé · `404` — Item introuvable


### `PUT /items/{id}`

**Modifie un item (remplacement complet)**

Réponses : `200` — Item modifié · `404` — Item introuvable


### `DELETE /items/{id}`

**Supprime un item**

Réponses : `204` — Supprimé (pas de contenu) · `404` — Item introuvable


### `GET /health`

**Healthcheck (teste la connexion à la BDD)**

Réponses : `200` — API + BDD OK · `503` — BDD injoignable


### `POST /p/v`

**Compte une visite du front (beacon, MYS-16)**

Réponses : `204` — Visite comptabilisée

