#Requires -Version 5.1
# ============================================================================
# archi/export-diagrams.ps1 — Exporte les vues C4 de myStack dans archi/exports/
#   - exports/site-html/  : site HTML statique interactif (index.html, sans serveur)
#   - exports/svg/        : une vue SVG par diagramme (lien direct dans le repo)
#   - exports/plantuml/   : les vues en PlantUML (source intermédiaire)
# Prérequis : Docker Desktop tournant. Aucun autre outil à installer.
# Pipeline : workspace.json -> plantuml (CLI structurizr) -> SVG (image plantuml/plantuml)
#   (la CLI structurizr v2026.10.26 ne rend pas directement PNG/SVG : pas de "dot",
#    et PNG/SVG via -url = "not supported in this build" -> on passe par PlantUML)
# ============================================================================
$archi = $PSScriptRoot
$img   = "structurizr/structurizr"
$puml  = "plantuml/plantuml"

Write-Host "==> Pull des images Docker (si besoin)..."
docker pull $img  | Out-Null
docker pull $puml | Out-Null

# Le workspace JSON contient la mise en page manuelle -> on l'utilise pour l'export.
# (Si seul le .dsl a changé, recharge d'abord le workspace dans http://localhost:8080
#  pour resynchroniser workspace.json, ou copie structure-c4.dsl sur workspace.dsl.)
$workspace = "/usr/local/structurizr/workspace.json"
if (-not (Test-Path "$archi\workspace.json")) {
    Write-Host "workspace.json absent : copie de structure-c4.dsl -> workspace.dsl"
    Copy-Item "$archi\structure-c4.dsl" "$archi\workspace.dsl" -Force
    $workspace = "/usr/local/structurizr/workspace.dsl"
}

Write-Host "==> Export site HTML statique..."
docker run --rm -v "${archi}:/usr/local/structurizr" $img export -workspace $workspace -format static -output /usr/local/structurizr/exports/site-html

Write-Host "==> Export PlantUML des vues..."
docker run --rm -v "${archi}:/usr/local/structurizr" $img export -workspace $workspace -format plantuml/c4plantuml -output /usr/local/structurizr/exports/plantuml

Write-Host "==> Conversion PlantUML -> SVG (conteneur plantuml/plantuml)..."
docker run --rm -v "${archi}:/data" -w /data $puml -tsvg -o /data/exports/svg /data/exports/plantuml/*.puml

Write-Host ""
Write-Host "OK -> $archi\exports\site-html\index.html  (site interactif)"
Write-Host "OK -> $archi\exports\svg\*.svg              (une vue par fichier)"
