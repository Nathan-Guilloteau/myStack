#Requires -Version 5.1
<#
.SYNOPSIS
    Importe les agents Vibe personnalisés (Davy, Archi) dans l'environnement Vibe.
.DESCRIPTION
    Copie les fichiers de définition des agents depuis ce dossier (vibe-agents)
    vers ~/.vibe/agents/ et ~/.vibe/prompts/ pour les rendre disponibles
    dans n'importe quel projet Vibe.
.PARAMETER ProjectPath
    Chemin optionnel d'un projet spécifique. Crée aussi un .vibe/agents/ local
    dans ce projet pour une configuration projet.
.EXAMPLE
    .\import-agents.ps1
    Importe les agents dans l'environnement Vibe global (~/.vibe/).
.EXAMPLE
    .\import-agents.ps1 -ProjectPath "C:\Projets\HelloWorld"
    Importe aussi les agents au niveau du projet spécifié.
.NOTES
    Auteur : Nathan Guilloteau
    Repo   : https://github.com/Nathan-Guilloteau/myStack/tree/main/vibe-agents
#>
param(
    [string]$ProjectPath = ""
)

$ErrorActionPreference = "Stop"

# --- Localisation ---
$ScriptDir  = Split-Path -Parent $MyInvocation.MyCommand.Path
$VibeHome   = Join-Path $env:USERPROFILE ".vibe"
$AgentsDir  = Join-Path $VibeHome "agents"
$PromptsDir = Join-Path $VibeHome "prompts"

Write-Host "Import des agents Vibe depuis : $ScriptDir" -ForegroundColor Cyan
Write-Host ""

# --- Création des dossiers cibles ---
foreach ($dir in @($AgentsDir, $PromptsDir)) {
    if (-not (Test-Path $dir)) {
        New-Item -ItemType Directory -Force -Path $dir | Out-Null
        Write-Host "  [CREATE] $dir" -ForegroundColor DarkGray
    }
}

# --- Copie des fichiers ---
$files = @(
    @{ Source = Join-Path $ScriptDir "agents\davy.toml";  Dest = Join-Path $AgentsDir "davy.toml";  Label = "Davy (sous-agent lead dev)" },
    @{ Source = Join-Path $ScriptDir "agents\archi.toml"; Dest = Join-Path $AgentsDir "archi.toml"; Label = "Archi (agent architecte)" },
    @{ Source = Join-Path $ScriptDir "prompts\archi.md";  Dest = Join-Path $PromptsDir "archi.md";  Label = "Prompt systeme Archi" }
)

$ok = 0
foreach ($f in $files) {
    if (Test-Path $f.Source) {
        Copy-Item -Path $f.Source -Destination $f.Dest -Force
        Write-Host "  [OK] $($f.Label) -> $($f.Dest)" -ForegroundColor Green
        $ok++
    } else {
        Write-Warning "  [MANQUANT] $($f.Source)"
    }
}

# --- Import au niveau projet (optionnel) ---
if ($ProjectPath -and (Test-Path $ProjectPath)) {
    $ProjectAgents = Join-Path $ProjectPath ".vibe\agents"
    if (-not (Test-Path $ProjectAgents)) {
        New-Item -ItemType Directory -Force -Path $ProjectAgents | Out-Null
    }
    Copy-Item -Path (Join-Path $ScriptDir "agents\davy.toml")  -Destination (Join-Path $ProjectAgents "davy.toml")  -Force
    Copy-Item -Path (Join-Path $ScriptDir "agents\archi.toml") -Destination (Join-Path $ProjectAgents "archi.toml") -Force
    Write-Host "  [PROJET] Agents copies dans $ProjectPath\.vibe\agents\" -ForegroundColor Cyan
}

# --- Résumé ---
Write-Host ""
Write-Host "$ok/$($files.Count) fichiers importes avec succes." -ForegroundColor $(if ($ok -eq $files.Count) { "Green" } else { "Yellow" })
Write-Host ""
Write-Host "Agents disponibles :" -ForegroundColor Yellow
Write-Host "  - Davy (sous-agent) : delegue par l'agent principal pour coder"
Write-Host "  - Archi (agent)      : vibe --agent archi   ou   /agent archi"
Write-Host ""
