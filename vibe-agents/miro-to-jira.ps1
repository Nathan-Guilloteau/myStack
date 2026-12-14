# miro-to-jira.ps1 - Transforme le USM Miro myStack en EPICs + Stories Jira
# Auteur : Popy (genere par Vibe) - 2026-12-14
# Usage : .\miro-to-jira.ps1 -JiraSite "nathan-guilloteau.atlassian.net" -Email "nathan.guilloteau@etik.com" -ProjectKey "MYS"
# Le token API est lu depuis la variable d'environnement JIRA_API_TOKEN (jamais en dur)

param(
    [Parameter(Mandatory=$true)][string]$JiraSite,
    [Parameter(Mandatory=$true)][string]$Email,
    [Parameter(Mandatory=$true)][string]$ProjectKey,
    [string]$MiroBoardUrl = "https://miro.com/app/board/uXjVEDZ3gbI=/"
)

$ErrorActionPreference = "Stop"

# --- Token depuis env var ---
$token = $env:JIRA_API_TOKEN
if (-not $token) {
    Write-Error "Variable d'environnement JIRA_API_TOKEN manquante."
    Write-Host "Pour la definir : setx JIRA_API_TOKEN ton-token (dans un nouveau terminal)"
    exit 1
}

$baseUri = "https://$JiraSite/rest/api/3"
$auth = [Convert]::ToBase64String([Text.Encoding]::ASCII.GetBytes("$Email`:$token"))
$headers = @{
    "Authorization" = "Basic $auth"
    "Content-Type"  = "application/json"
}

Write-Host "=== Miro -> Jira : sync USM myStack ===" -ForegroundColor Cyan
Write-Host "Site Jira : $JiraSite | Projet : $ProjectKey"
Write-Host ""

# --- 1. Verifier que le projet existe et que les issuetypes Epic/Story sont dispos ---
Write-Host "[1/3] Verification du projet Jira..."
$project = Invoke-RestMethod -Uri "$baseUri/project/$ProjectKey" -Headers $headers -Method Get
Write-Host "  Projet trouve : $($project.name) (key=$ProjectKey, type=$($project.projectTypeKey))" -ForegroundColor DarkGray

# --- 2. Structure USM (extraite du board Miro) ---
$usm = @(
    @{ Epic = "EPIC-1: Cadrage du besoin (Miro)"; Stories = @(
        "US-1: Definir un besoin sur Miro (User Story Mapping)",
        "US-2: Creer des maquettes wireframes sur Miro"
    )},
    @{ Epic = "EPIC-2: Integration Miro vers Jira"; Stories = @(
        "US-3: US ecrites automatiquement dans Jira depuis Miro",
        "US-4: Backlog Jira alimente et priorise (Popy)"
    )},
    @{ Epic = "EPIC-3: Application myStack"; Stories = @(
        "US-5: CRUD basique + BDD PostgreSQL (valider gestion BDD)",
        "US-6: Chat IA branche a la BDD (recherche langage naturel) [A AFFINER]",
        "US-7: Davy developpe les US sur demande (delegation)"
    )},
    @{ Epic = "EPIC-4: Qualite et CI/CD"; Stories = @(
        "US-8: Tests automatiques via GitHub Actions a chaque push",
        "US-9: Documentation MD auto-generee dans GitHub",
        "US-10: Swagger/OpenAPI auto-genere de toute l API"
    )},
    @{ Epic = "EPIC-5: Supervision"; Stories = @(
        "US-11: Grafana connecte (supervision technique + fonctionnelle)"
    )}
)

function New-JiraIssue($summary, $descriptionText, $issueType, $extraFields) {
    $fields = @{
        project   = @{ key = $ProjectKey }
        summary   = $summary
        issuetype = @{ name = $issueType }
    }
    $desc = @{
        type = "doc"; version = 1
        content = @(@{
            type = "paragraph"
            content = @(@{ type = "text"; text = $descriptionText })
        })
    }
    $fields["description"] = $desc
    foreach ($k in $extraFields.Keys) { $fields[$k] = $extraFields[$k] }
    $body = @{ fields = $fields } | ConvertTo-Json -Depth 6
    return Invoke-RestMethod -Uri "$baseUri/issue" -Headers $headers -Method Post -Body $body
}

# --- 3. Creer EPICs puis Stories ---
Write-Host "[2/3] Creation des EPICs..."
$epicKeys = @{}
foreach ($block in $usm) {
    try {
        $resp = New-JiraIssue -summary $block.Epic -descriptionText "EPIC issue du USM Miro : $MiroBoardUrl" -issueType "Epic" -extraFields @{}
        $epicKeys[$block.Epic] = $resp.key
        Write-Host "  [EPIC] $($resp.key) - $($block.Epic)" -ForegroundColor Magenta
    } catch {
        Write-Warning "  Echec EPIC '$($block.Epic)': $($_.Exception.Message)"
    }
}

Write-Host "[3/3] Creation des Stories..."
$storyCount = 0
foreach ($block in $usm) {
    $epicKey = $epicKeys[$block.Epic]
    if (-not $epicKey) { continue }
    foreach ($story in $block.Stories) {
        try {
            $resp = New-JiraIssue -summary $story -descriptionText "US issue du USM Miro : $MiroBoardUrl - liee a l'EPIC $epicKey" -issueType "Story" -extraFields @{ parent = @{ key = $epicKey } }
            Write-Host "  [US] $($resp.key) - $story" -ForegroundColor Green
            $storyCount++
        } catch {
            Write-Warning "  Echec US '$story': $($_.Exception.Message)"
        }
    }
}

Write-Host ""
Write-Host "=== Termine : $($epicKeys.Count) EPICs, $storyCount Stories creees dans $ProjectKey ===" -ForegroundColor Cyan
Write-Host "Board Jira : https://$JiraSite/jira/software/c/projects/$ProjectKey/board"
