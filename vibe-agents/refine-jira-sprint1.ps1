# refine-jira-sprint1.ps1 - Met a jour les US MYS avec redaction propre + Gherkin, et les met dans Sprint 1
# Auteur : Popy (genere par Vibe) - 2026-12-14

param(
    [Parameter(Mandatory=$true)][string]$JiraSite,
    [Parameter(Mandatory=$true)][string]$Email,
    [Parameter(Mandatory=$true)][string]$ProjectKey
)

$ErrorActionPreference = "Stop"
$token = $env:JIRA_API_TOKEN
if (-not $token) { Write-Error "JIRA_API_TOKEN manquante"; exit 1 }

$baseUri = "https://$JiraSite/rest/api/3"
$auth = [Convert]::ToBase64String([Text.Encoding]::ASCII.GetBytes("$Email`:$token"))
$headers = @{ "Authorization" = "Basic $auth"; "Content-Type" = "application/json" }

function ToAdf([string]$markdown) {
    $lines = $markdown -split "`r?`n"
    $content = @()
    foreach ($line in $lines) {
        if ($line.Trim() -eq "") { continue }
        if ($line -match "^### (.+)$") { $content += @{ type="heading"; attrs=@{level=3}; content=@(@{type="text"; text=$Matches[1]}) }; continue }
        if ($line -match "^## (.+)$") { $content += @{ type="heading"; attrs=@{level=2}; content=@(@{type="text"; text=$Matches[1]}) }; continue }
        if ($line -match "^- (.+)$") { $content += @{ type="paragraph"; content=@(@{type="text"; text="- "+$Matches[1]}) }; continue }
        $content += @{ type="paragraph"; content=@(@{type="text"; text=$line}) }
    }
    return @{ type="doc"; version=1; content=$content }
}

# Descriptions en here-strings (pas de probleme de guillemets)
$desc6 = @"
## User Story
En tant que **Nathan (Product Owner)**, je veux **definir un besoin sur Miro en User Story Mapping**, afin de **structurer et partager la vision produit avant tout developpement**.

## Criteres d'acceptation (Gherkin)
- Given un board Miro 'User Story Mapping' dans l'espace myStack
- When je cree des activites (colonnes) et des post-its d'etapes
- Then le besoin est cartographie, lisible et partageable avec l'equipe

## Notes tech
- Board : https://miro.com/app/board/uXjVEDZ3gbI=/
"@

$desc7 = @"
## User Story
En tant que **Nathan**, je veux **creer des maquettes wireframes basse fidelite sur Miro**, afin de **valider l'UX et l'ergonomie avant d'ecrire une ligne de code**.

## Criteres d'acceptation (Gherkin)
- Given un besoin cartographie sur le board USM
- When je dessine 2 propositions de maquettes (A: CRUD simple, B: CRUD + chat IA)
- Then les maquettes sont visibles sur le board 'Maquettes myStack' et pretes a review

## Notes tech
- Board : https://miro.com/app/board/uXjVECiTvL0=/
"@

$desc8 = @"
## User Story
En tant que **Popy (agent Product Owner)**, je veux **transformer automatiquement les post-its du USM Miro en tickets Jira**, afin de **garder Miro et Jira synchronises sans effort manuel**.

## Criteres d'acceptation (Gherkin)
- Given des post-its US sur le board Miro USM
- When je lance miro-to-jira.ps1 avec le token JIRA_API_TOKEN
- Then chaque activite devient un EPIC et chaque post-it une Story liee a son EPIC dans MYS
- And la description du ticket contient le lien vers le board Miro

## Notes tech
- Script : myStack/vibe-agents/miro-to-jira.ps1
- API REST Jira v3, auth Basic email+token, champ parent pour lier Story->EPIC
"@

$desc9 = @"
## User Story
En tant que **Nathan**, je veux **un backlog Jira priorise et classe par EPIC**, afin de **savoir exactement quoi livrer en premier**.

## Criteres d'acceptation (Gherkin)
- Given des Stories dans le backlog Jira MYS
- When je les ordonne par priorite (MVP d'abord)
- Then le board Jira affiche l'ordre de traitement
- And chaque Story est liee a son EPIC (champ parent)

## Notes tech
- Priorite MVP : US-1,2,3,4,5,8 - le reste en V1
"@

$desc10 = @"
## User Story
En tant que **Nathan**, je veux **une API CRUD basique connectee a une base PostgreSQL**, afin de **valider qu'on sait lire/ecrire/supprimer des donnees en BDD**.

## Criteres d'acceptation (Gherkin)
- Given une BDD PostgreSQL avec une table items (id, name, description, created_at)
- And l'API expose POST/GET/PUT/DELETE sur /items
- When je fais POST /items avec {name, description}
- Then reponse 201 et l'item est persiste en BDD
- When je fais GET /items/:id
- Then reponse 200 avec l'item
- When je fais PUT /items/:id
- Then reponse 200 et l'item est mis a jour
- When je fais DELETE /items/:id
- Then reponse 204 et l'item n'est plus en BDD

## Notes tech (Archy/Davy)
- Stack : Node.js + Express + TypeScript
- BDD : PostgreSQL via Docker (docker-compose.yml)
- ORM : Prisma (simple, type-safe, bien documente pour Nathan)
- Table items : id SERIAL PK, name VARCHAR(255), description TEXT, created_at TIMESTAMP
"@

$desc11 = @"
## User Story
[A AFFINER AVEC NATHAN]
En tant que **Nathan**, je veux **poser des questions en langage naturel a la BDD via une fenetre de chat IA**, afin d'**obtenir des reponses depuis la BDD sans ecrire de SQL**.

## Criteres d'acceptation (Gherkin)
- A AFFINER avec Nathan

## Notes tech (Archy)
- Approche : text-to-SQL via Mistral API, execution READ-ONLY
- Securite : prompt strict + validation requete (EXPLAIN only, pas de DROP/INSERT/UPDATE)
- Budget API : cap mensuel ~5 EUR, log de chaque appel
"@

$desc12 = @"
## User Story
En tant que **Popy (agent PO)**, je veux **deleguer le developpement d'un ticket Jira a Davy (lead dev)**, afin que **le code soit produit avec des explications pedagogiques**.

## Criteres d'acceptation (Gherkin)
- Given un ticket MYS-x en statut 'To Do' avec criteres Gherkin definis
- When Nathan demande a Davy de le developper
- Then Davy cree une branche MYS-x-nom-feature
- And commit avec smart commit MYS-x
- And ouvre une PR avec la cle MYS-x dans le titre
- And le code est commente en francais

## Notes tech
- Convention branche : MYS-x-description
- Smart commits : MYS-x #comment / #in-progress / #done / #time 2h
"@

$desc13 = @"
## User Story
En tant que **Nathan**, je veux **une pipeline GitHub Actions qui lance les tests a chaque push**, afin de **garantir que le code ne casse rien**.

## Criteres d'acceptation (Gherkin)
- Given du code pushe sur la branche main ou une PR ouverte
- When le workflow GitHub Actions se declenche
- Then les tests unitaires s'executent
- And le statut du commit/PR affiche pass/fail
- And en cas d'echec, un rapport detaille est disponible dans l'onglet Actions

## Notes tech (Davy)
- Fichier : .github/workflows/tests.yml
- Etapes : install deps -> lint -> tests unitaires (Jest/Vitest) -> build
- Badge de statut dans le README
"@

$desc14 = @"
## User Story
En tant que **Nathan**, je veux **un fichier docs/api.md auto-genere a chaque push**, afin de **maintenir la documentation a jour sans y penser**.

## Criteres d'acceptation (Gherkin)
- Given des routes API documentees (swagger-jsdoc ou commentaires standard)
- When le workflow GitHub Actions se lance sur main
- Then un script genere docs/api.md
- And le fichier est commite automatiquement dans le repo

## Notes tech (Davy)
- Script Node dans scripts/generate-docs.js
- Source : commentaires JSDoc des routes + swagger output
- Declencheur : workflow .github/workflows/docs.yml sur push main
"@

$desc15 = @"
## User Story
En tant que **Nathan**, je veux **une documentation Swagger/OpenAPI auto-generee de toute l'API**, afin de **tester chaque endpoint facilement via Swagger UI**.

## Criteres d'acceptation (Gherkin)
- Given des routes Express annotees avec swagger-jsdoc
- When le serveur demarre
- Then GET /api-docs retourne le Swagger UI
- And toutes les routes /items (GET/POST/PUT/DELETE) y figurent avec leurs schemas

## Notes tech (Davy)
- Packages : swagger-jsdoc + swagger-ui-express
- Fichier de config : swagger.config.js
- URL : http://localhost:3000/api-docs
"@

$desc16 = @"
## User Story
En tant que **Nathan**, je veux **un dashboard Grafana connecte a myStack**, afin de **superviser techniquement (latence, erreurs) et fonctionnellement (nb items, usage) l'application**.

## Criteres d'acceptation (Gherkin)
- Given une instance Grafana Cloud Free
- And myStack expose des metriques (endpoint /metrics ou logs)
- When je cree un dashboard Grafana avec une datasource connectee
- Then le dashboard affiche les metriques en temps reel
- And je peux partager le dashboard via un lien

## Notes tech (Archy)
- Grafana Cloud Free : 10k metriques/mois, gratuit
- Source de donnees : PostgreSQL directement (req SQL) ou /metrics Prometheus
- Dashboards : latence API, nb requetes, erreurs 5xx, nb items en BDD
"@

$us = @(
    @{ Key="MYS-6";  Summary="En tant que Nathan (PO), je veux definir un besoin sur Miro en USM, afin de structurer la vision produit avant dev"; Desc=$desc6 },
    @{ Key="MYS-7";  Summary="En tant que Nathan, je veux creer des maquettes wireframes sur Miro, afin de valider l'UX avant de coder"; Desc=$desc7 },
    @{ Key="MYS-8";  Summary="En tant que Popy (agent PO), je veux que les US Miro soient ecrites auto dans Jira, afin d'eviter la ressaisie"; Desc=$desc8 },
    @{ Key="MYS-9";  Summary="En tant que Nathan, je veux un backlog Jira priorise par EPIC, afin de savoir quoi livrer en premier"; Desc=$desc9 },
    @{ Key="MYS-10"; Summary="En tant que Nathan, je veux un CRUD basique connecte a PostgreSQL, afin de valider la gestion BDD"; Desc=$desc10 },
    @{ Key="MYS-11"; Summary="[A AFFINER] En tant que Nathan, je veux poser des questions en LN a la BDD via un chat IA"; Desc=$desc11 },
    @{ Key="MYS-12"; Summary="En tant que Popy, je veux deleguer le dev d'une US a Davy, afin qu'il code avec explications pedagogiques"; Desc=$desc12 },
    @{ Key="MYS-13"; Summary="En tant que Nathan, je veux des tests auto via GitHub Actions a chaque push, afin de garantir la non-regression"; Desc=$desc13 },
    @{ Key="MYS-14"; Summary="En tant que Nathan, je veux une doc MD auto-generee dans GitHub, afin de documenter sans effort manuel"; Desc=$desc14 },
    @{ Key="MYS-15"; Summary="En tant que Nathan, je veux un Swagger auto-genere de l'API, afin de tester les endpoints via Swagger UI"; Desc=$desc15 },
    @{ Key="MYS-16"; Summary="En tant que Nathan, je veux Grafana connecte a myStack, afin de superviser l'app tech et fonctionnellement"; Desc=$desc16 }
)

# --- 1. Board ---
Write-Host "[1/4] Recherche du board Jira..."
$boards = Invoke-RestMethod -Uri "https://$JiraSite/rest/agile/1.0/board?projectKeyOrId=$ProjectKey" -Headers $headers -Method Get
$boardId = $boards.values[0].id
Write-Host "  Board : id=$boardId ($($boards.values[0].name))"

# --- 2. Creer Sprint 1 ---
Write-Host "[2/4] Creation du Sprint 1..."
$startDate = (Get-Date).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ss.fffZ")
$endDate = (Get-Date).AddDays(14).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ss.fffZ")
$sprintBody = @{ name = "Sprint 1 - myStack V1"; originBoardId = $boardId } | ConvertTo-Json -Depth 3
$sprint = Invoke-RestMethod -Uri "https://$JiraSite/rest/agile/1.0/sprint" -Headers $headers -Method Post -Body $sprintBody
Write-Host "  Sprint cree : id=$($sprint.id) - $($sprint.name)"

# --- 3. Mettre a jour les US ---
Write-Host "[3/4] Mise a jour des US (redaction + Gherkin)..."
foreach ($u in $us) {
    $body = @{ fields = @{ summary = $u.Summary; description = ToAdf $u.Desc } } | ConvertTo-Json -Depth 10
    try {
        Invoke-RestMethod -Uri "$baseUri/issue/$($u.Key)" -Headers $headers -Method Put -Body $body | Out-Null
        $s = $u.Summary; if ($s.Length -gt 70) { $s = $s.Substring(0,70) + "..." }
        Write-Host "  [OK] $($u.Key) - $s" -ForegroundColor Green
    } catch {
        Write-Warning "  [ERR] $($u.Key): $($_.Exception.Message)"
    }
}

# --- 4. Sprint 1 ---
Write-Host "[4/4] Ajout des US au Sprint 1..."
$issueKeys = $us | ForEach-Object { $_.Key }
$sprintIssuesBody = @{ issues = $issueKeys } | ConvertTo-Json
try {
    Invoke-RestMethod -Uri "https://$JiraSite/rest/agile/1.0/sprint/$($sprint.id)/issue" -Headers $headers -Method Post -Body $sprintIssuesBody | Out-Null
    Write-Host "  $($issueKeys.Count) issues ajoutees au Sprint 1" -ForegroundColor Cyan
} catch {
    Write-Warning "  Erreur sprint: $($_.Exception.Message)"
}

Write-Host ""
Write-Host "=== TERMINE ===" -ForegroundColor Cyan
Write-Host "Board : https://$JiraSite/jira/software/c/projects/$ProjectKey/board"
