# myStack — API CRUD + PostgreSQL (MYS-10)

## Prérequis

- Node.js 22+ (`node --version`)
- Docker Desktop (pour PostgreSQL)

## Lancer le projet

```powershell
# 1. Installer les dépendances
npm install

# 2. Lancer PostgreSQL en arrière-plan
docker compose up -d

# 3. Créer la table dans la BDD (migration Prisma)
copy .env.example .env
npx prisma migrate dev --name init

# 4. Démarrer l'API en mode dev
npm run dev
```

## Tester l'API

| Méthode | URL | Description |
|---------|-----|-------------|
| GET | http://localhost:3000/items | Liste tous les items |
| GET | http://localhost:3000/items/:id | Détail d'un item |
| POST | http://localhost:3000/items | Crée un item `{name, description}` |
| PUT | http://localhost:3000/items/:id | Modifie un item |
| DELETE | http://localhost:3000/items/:id | Supprime un item |
