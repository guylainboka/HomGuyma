# Installer HomGuyma : la coque + le service. Nécessite l'administrateur (UAC) pour le service.
# Sans le service, la coque s'installe quand même et démarre par la clé Run.
$ErrorActionPreference = "Stop"
$dir = "$env:LOCALAPPDATA\Programs\HomGuyma"
New-Item -ItemType Directory -Force -Path $dir | Out-Null
Copy-Item "homguyma.exe" $dir -Force
Copy-Item "homguyma-daemon.exe" $dir -Force
Write-Host "Installation de la coque..."
& "$dir\homguyma.exe" --install
Write-Host "Installation du service (nécessite l'administrateur)..."
Start-Process "$dir\homguyma-daemon.exe" -ArgumentList "--install-service" -Verb RunAs -Wait
Write-Host "HomGuyma est installé : la coque démarre à l'ouverture de votre session."
