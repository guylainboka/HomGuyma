# Retirer HomGuyma : la coque d'abord (rend la taskbar), puis le service (admin).
$ErrorActionPreference = "Continue"
$dir = "$env:LOCALAPPDATA\Programs\HomGuyma"
if (Test-Path "$dir\homguyma.exe") {
    Write-Host "Retrait de la coque..."
    & "$dir\homguyma.exe" --uninstall
}
Write-Host "Retrait du service (nécessite l'administrateur)..."
Start-Process "$dir\homguyma-daemon.exe" -ArgumentList "--remove-service" -Verb RunAs -Wait
Write-Host "HomGuyma est retiré. La barre des tâches de Windows est revenu."
