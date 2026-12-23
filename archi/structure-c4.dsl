// ============================================================
// archi/structure-c4.dsl — Architecture myStack (modèle C4)
// "Structure C4" — à ouvrir dans Structurizr (local via Docker, voir README)
// Vues : Containers, Composants API, Composants Frontend, Déploiement, Dynamiques
// Export auto : export-diagrams.ps1 -> exports/svg + exports/site-html
// ============================================================

workspace "myStack" "Architecture technique du code myStack" {

    model {
        // --- Acteurs ---
        dev = person "Développeur" "Conçoit, code et déploie myStack (agent Davy / Poppy / Archie ou humain)"

        user = person "Utilisateur" "Consulte et gère les items via l'IHM"

        myStack = softwareSystem "myStack" "Application full-stack de gestion d'items (CRUD)" {

            // --- Conteneurs (niveau C2) ---
            frontend = container "Frontend SPA" "IHM React — Vite + TypeScript + shadcn/ui, calquée sur les maquettes Stitch (ADR-003)" "React 18, Vite, shadcn/ui, Tailwind" {
                appComponent = component "App.tsx" "Composant racine : authStatus (checking/anonymous/authenticated), recherche, CRUD, login/logout" "React Component"
                apiClient = component "api.ts" "Client HTTP vers l'API (/items, /auth) + gestion token Bearer localStorage + 401 auto-logout" "fetch + VITE_API_URL"
                loginPage = component "components/LoginPage.tsx" "Écran de connexion Stitch : profils Nathan/Mélanie, pavé PIN 3×4, dots colorés, auto-submit, clavier physique (ADR-006)" "React Component"
                views = component "components/ (AppBar, ItemsTable/ItemsCards, ItemDialog, States...)" "Vues desktop (table+modale) / mobile (cartes+bottom sheet), skeletons, état erreur+retry, logout 🚪" "React Components"
                theme = component "lib/theme.ts + index.css" "Design tokens Stitch light/dark (Corail & Azur / Charbon & Néon), dark par défaut" "CSS variables + Tailwind"
                uiKit = component "components/ui/*" "Composants UI shadcn (button variant action, input, skeleton) + <dialog> natif" "Tailwind + CVA + dialog HTML natif"
            }

            api = container "API REST" "Serveur Express — Node.js + TypeScript" "Express, TypeScript" {
                bootstrap = component "index.ts" "Bootstrap : démarre Express, CORS, seed users au boot, branche les routes, middleware erreur global" "Express app"
                authModule = component "auth.ts" "Hash PIN scrypt+salt, sessions BDD (token 32 octets, exp 7j), requireAuth, ensureSeedUsers, asyncHandler (ADR-006)" "Module auth"
                authRoute = component "routes/auth.ts" "Routes auth : GET /accounts, POST /auth/login, POST /auth/logout, GET /auth/me" "Express Router"
                itemsRoute = component "routes/items.ts" "Routes CRUD /items (GET, POST, PUT, DELETE) — protégées par requireAuth" "Express Router"
                itemService = component "services/itemService.ts" "Logique métier items (validation, appels Prisma)" "Service"
                prisma = component "Prisma Client" "ORM — génère le client TS depuis schema.prisma (Item, User, Session)" "Prisma"
            }

            db = container "Base de données" "PostgreSQL — tables items, User, Session, CiResult" "PostgreSQL 16" {
                itemsTable = component "Table items" "id, name, description, createdAt, updatedAt" "Table SQL"
                usersTable = component "Table User" "id, name, pinHash (scrypt$salt$hash), createdAt (ADR-006)" "Table SQL"
                sessionsTable = component "Table Session" "id, token (32 octets hex), userId, expiresAt (7j), createdAt (ADR-006)" "Table SQL"
                ciResultTable = component "Table CiResult" "Ligne unique id=1 : success, ranAt — persiste le dernier résultat smoke test CI pour restaurer les jauges Grafana au boot (survit aux redémarrages Railway)" "Table SQL"
            }

            cicd = container "CI/CD" "Pipeline GitHub Actions — build + tests + déploiement auto" "GitHub Actions" {
                smoke = component "Smoke tests" "Vérifie API Railway + BDD Supabase + CRUD + frontend Vercel à chaque push" "Workflow GHA"
            }
        }

        // --- Environnement de déploiement (niveau C4 Deployment) ---
        deploymentEnvironment "Production" {
            deploymentNode "Vercel" "Héberge le frontend SPA (build Vite auto à chaque push)" "Vercel Edge Network" {
                containerInstance frontend
            }
            deploymentNode "Railway" "Héberge l'API Express (nixpacks : prisma generate + build + start)" "Railway container" {
                containerInstance api
            }
            deploymentNode "Supabase" "Héberge la base PostgreSQL managée" "Supabase Postgres" {
                containerInstance db
            }
            deploymentNode "GitHub Actions" "CI/CD : smoke tests à chaque push sur main" "GitHub Actions runner" {
                containerInstance cicd
            }
            deploymentNode "Grafana Cloud" "Supervision prod — dashboards (API scrapée via /metrics, BDD en read-only) — ADR-005" "Grafana Cloud SaaS (grafana.net)" {
            }
        }

        // --- Système externe : supervision (MYS-16, ADR-005) ---
        grafana = softwareSystem "Grafana Cloud" "Supervision de la prod — métriques API (scraping /metrics) + métriques BDD (PostgreSQL read-only)" "External"

        // --- Relations acteurs ---
        dev -> frontend "Code, review, déploie" "Git / GitHub"
        dev -> cicd "Push du code, déclenche le pipeline" "Git push"
        user -> frontend "Utilise l'IHM" "HTTPS (Vercel)"

        // --- Relations système ---
        frontend -> api "Appelle l'API REST (JSON) — /items + /auth avec Bearer token" "HTTPS"
        api -> db "Lit/écrit items, users, sessions" "Prisma (SQL)"
        cicd -> frontend "Déploie le frontend" "Vercel CLI"
        cicd -> api "Déploie l'API" "Railway"
        cicd -> db "Vérifie la BDD (smoke tests avec login CI)" "HTTPS + Prisma"
        grafana -> api "Scrape GET /metrics (Bearer METRICS_TOKEN) toutes les 30s" "HTTPS"
        grafana -> db "Requêtes read-only (rôle grafana_ro, pooler 6543 + policy RLS)" "PostgreSQL"

        // --- Relations internes API ---
        bootstrap -> authModule "Seed users au boot (ensureSeedUsers)" "Appel de fonction"
        bootstrap -> authRoute "Monte le router /auth + /accounts" "Express use()"
        bootstrap -> itemsRoute "Monte le router /items (derrière requireAuth)" "Express use()"
        authRoute -> authModule "Login/logout/me : verifyPin, createSession, deleteSession, userForToken" "Appels de fonctions"
        authRoute -> prisma "Lecture User (comptes, login)" "Prisma Client"
        authModule -> prisma "CRC sessions, lecture User pour requireAuth" "Prisma Client"
        itemsRoute -> authModule "requireAuth sur chaque route /items" "Middleware"
        itemsRoute -> itemService "Délègue la logique métier" "Appels de fonctions"
        itemService -> prisma "Requêtes CRUD" "Prisma Client"
        prisma -> itemsTable "SQL" "Prisma"
        prisma -> usersTable "SQL" "Prisma"
        prisma -> sessionsTable "SQL" "Prisma"
        prisma -> ciResultTable "SQL (upsert résultat CI + restauration au boot)" "Prisma"

        // --- Relations internes frontend ---
        appComponent -> apiClient "Appelle fetchAccounts/login/logout/me + fetchItems/createItem/..." "fetch"
        appComponent -> loginPage "Affiche l'écran de connexion si anonymous" "React"
        appComponent -> views "Affiche liste/table/cartes, modale, états (si authenticated)" "React"
        appComponent -> theme "Applique le thème light/dark" "classe .dark"
        appComponent -> uiKit "Utilise les composants UI" "React"
        loginPage -> apiClient "Soumet le PIN (login)" "fetch"
        apiClient -> api "HTTP + Authorization: Bearer <token>" "JSON"
    }

    views {
        systemContext myStack "context" "Vue contexte — myStack, acteurs et systèmes externes (dont Grafana Cloud)" {
            include *
            autoLayout lr
        }

        container myStack "containers" "Vue conteneurs — Frontend, API, BDD, CI/CD" {
            include *
            autoLayout lr
        }

        component api "api-components" "Vue composants — internes de l'API (routes, service, Prisma)" {
            include *
            autoLayout lr
        }

        component frontend "frontend-components" "Vue composants — internes du frontend (App, api, vues, thème, ui)" {
            include *
            autoLayout lr
        }

        deployment myStack "Production" "deployment-prod" "Vue déploiement — où tourne chaque conteneur en prod" {
            include *
            autoLayout lr
        }



        styles {
            element "Person" {
                background #08427b
                color #ffffff
                shape person
            }
            element "Software System" {
                background #1168bd
                color #ffffff
            }
            element "Container" {
                background #438dd5
                color #ffffff
            }
            element "Component" {
                background #85bbf0
                color #000000
            }
        }
    }
}
