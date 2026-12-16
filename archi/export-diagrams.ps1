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

# La source de vérité est structure-c4.dsl : on la copie toujours dans workspace.dsl
# (le conteneur local lit ce fichier au démarrage) avant d'exporter.
Copy-Item "$archi\structure-c4.dsl" "$archi\workspace.dsl" -Force
$workspace = "/usr/local/structurizr/workspace.dsl"

# Nettoyage : on repart d'un dossier exports propre (supprime les vues retirées du DSL)
if (Test-Path "$archi\exports") { Remove-Item -Recurse -Force "$archi\exports" }

Write-Host "==> Export site HTML statique..."
docker run --rm -v "${archi}:/usr/local/structurizr" $img export -workspace $workspace -format static -output /usr/local/structurizr/exports/site-html

Write-Host "==> Export PlantUML des vues..."
docker run --rm -v "${archi}:/usr/local/structurizr" $img export -workspace $workspace -format plantuml/c4plantuml -output /usr/local/structurizr/exports/plantuml

Write-Host "==> Conversion PlantUML -> SVG (conteneur plantuml/plantuml)..."
New-Item -ItemType Directory -Force -Path "$archi\exports\svg" | Out-Null
$pumls = Get-ChildItem "$archi\exports\plantuml\*.puml" | ForEach-Object { "/data/exports/plantuml/$($_.Name)" }
docker run --rm -v "${archi}:/data" -w /data $puml -tsvg -o /data/exports/svg $pumls

Write-Host ""
Write-Host "OK -> $archi\exports\site-html\index.html  (site interactif)"
Write-Host "OK -> $archi\exports\svg\*.svg              (une vue par fichier)"
