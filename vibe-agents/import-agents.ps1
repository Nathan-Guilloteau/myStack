#Requires -Version 5.1
<#
.SYNOPSIS
    Importe les agents Vibe personnalisÃ©s (Davy, Archy, Popy) dans l'environnement Vibe.
.DESCRIPTION
    Copie les fichiers de dÃ©finition des agents depuis ce dossier (vibe-agents)
    vers ~/.vibe/agents/ et ~/.vibe/prompts/ pour les rendre disponibles
    dans n'importe quel projet Vibe.
.PARAMETER ProjectPath
    Chemin optionnel d'un projet spÃ©cifique. CrÃ©e aussi un .vibe/agents/ local
    dans ce projet pour une configuration projet.
.EXAMPLE
    .\import-agents.ps1
    Importe les agents dans l'environnement Vibe global (~/.vibe/).
.EXAMPLE
    .\import-agents.ps1 -ProjectPath "C:\Projets\HelloWorld"
    Importe aussi les agents au niveau du projet spÃ©cifiÃ©.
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

# --- CrÃ©ation des dossiers cibles ---
foreach ($dir in @($AgentsDir, $PromptsDir)) {
    if (-not (Test-Path $dir)) {
        New-Item -ItemType Directory -Force -Path $dir | Out-Null
        Write-Host "  [CREATE] $dir" -ForegroundColor DarkGray
    }
}

# --- Copie des fichiers ---
$files = @(
    @{ Source = Join-Path $ScriptDir "agents\davy.toml";  Dest = Join-Path $AgentsDir "davy.toml";  Label = "Davy (sous-agent lead dev)" },
    @{ Source = Join-Path $ScriptDir "agents\Archy.toml"; Dest = Join-Path $AgentsDir "Archy.toml"; Label = "Archy (agent Archytecte)" },
    @{ Source = Join-Path $ScriptDir "agents\popy.toml";  Dest = Join-Path $AgentsDir "popy.toml";  Label = "Popy (agent Product Owner)" },
    @{ Source = Join-Path $ScriptDir "agents\daisy.toml";  Dest = Join-Path $AgentsDir "daisy.toml";  Label = "Daisy (agent UIX designer)" },
    @{ Source = Join-Path $ScriptDir "prompts\Archy.md";  Dest = Join-Path $PromptsDir "Archy.md";  Label = "Prompt systeme Archy" }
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
    Copy-Item -Path (Join-Path $ScriptDir "agents\Archy.toml") -Destination (Join-Path $ProjectAgents "Archy.toml") -Force
    Copy-Item -Path (Join-Path $ScriptDir "agents\popy.toml")  -Destination (Join-Path $ProjectAgents "popy.toml")  -Force
    Copy-Item -Path (Join-Path $ScriptDir "agents\daisy.toml")  -Destination (Join-Path $ProjectAgents "daisy.toml")  -Force
    Write-Host "  [PROJET] Agents copies dans $ProjectPath\.vibe\agents\" -ForegroundColor Cyan
}

# --- RÃ©sumÃ© ---
Write-Host ""
Write-Host "$ok/$($files.Count) fichiers importes avec succes." -ForegroundColor $(if ($ok -eq $files.Count) { "Green" } else { "Yellow" })
Write-Host ""
Write-Host "Agents disponibles :" -ForegroundColor Yellow
Write-Host "  - Davy (sous-agent) : delegue par l'agent principal pour coder"
Write-Host "  - Archy (agent)      : vibe --agent Archy   ou   /agent Archy"
Write-Host "  - Popy  (agent)      : vibe --agent popy    ou   /agent popy  (Product Owner, Miro myStack)"
Write-Host "  - Daisy (agent)      : vibe --agent daisy   ou   /agent daisy (UIX designer, cross-platform)"
Write-Host ""
