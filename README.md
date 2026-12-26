# HomGuyma — un shell pour Windows 10 et 11

HomGuyma n'est pas une application dans une fenêtre : c'est une **coque** (shell). Installée
une fois, elle démarre avec la machine par un **service Windows**, cache la barre des tâches de
Windows — de façon toujours réversible — et offre la sienne : une barre d'îlots de verre avec un
menu Démarrer, les applications réellement installées, le tray des autres programmes, et les
vrais réglages rapides.

> ⚠️ Version 2.0 — réécriture Rust complète. L'ancienne architecture Electron (v1.x) a été
> retirée : plus de Chromium, plus de serveur HTTP, plus de SQLite.

## Architecture

```
crates/
  core/      Config TOML, couleurs, géométrie, fichiers atomiques. Testé hors Windows.
  platform/  Tout ce que la coque demande à Windows : apps, fenêtres, taskbar, tray,
             presse-papiers, stats CPU/RAM/disque/réseau, audio, énergie, réseau.
  compose/   Le rendu sur le compositor Windows (UI.Composition + Direct2D) : peinture
             rare, mouvement au compositor. MIT/Apache-2.0, porté de smooth.
  shell/     homguyma.exe : la barre, le menu Démarrer, la boucle, le garde.
  daemon/    homguyma-daemon.exe : le service SCM qui lance le shell dans la session de
             l'utilisateur (WTSQueryUserToken + CreateProcessAsUserW) et le relance.
```

Le service s'installe avec `homguyma-daemon.exe --install-service` (administrateur, une fois) ;
au quotidien, tout tourne dans la session de l'utilisateur, sans droits.

## Données 100 % réelles

Rien n'est simulé. Ce qui n'est pas encore connu est vide ou `None`, jamais inventé :

- **Applications** : la vraie liste du menu Démarrer (`shell:AppsFolder`, Store + Win32),
  vraies icônes (`IExtractIconW`), vraies épingles de la taskbar.
- **Statut** : CPU (`GetSystemTimes`), RAM (`GlobalMemoryStatusEx`), disques
  (`GetDiskFreeSpaceExW` + `IOCTL_DISK_PERFORMANCE`), réseau (`GetIfEntry`), batterie
  (`GetSystemPowerStatus`) — échantillonnés seulement quand l'îlot est affiché.
- **Tray** : le vrai protocole `Shell_TrayWnd` — les icônes des autres programmes arrivent chez
  nous, chaque message est retransmis à la vraie taskbar d'Explorer, qui reste intacte.
- **Presse-papiers** : historique réel via `AddClipboardFormatListener` ; ce qu'un gestionnaire
  de mots de passe marque secret est ignoré.
- **Audio** : volume et mute réels (`IAudioEndpointVolume`). **Énergie** : les vrais modes par
  `PowerSetActiveOverlayScheme`.

## Légèreté

Peinture sur le processeur (D3D WARP) : quelques millisecondes une fois, puis le mouvement
appartient au compositor du système ; entre deux événements, le programme dort dans
`GetMessageW`. Pas de boucle de rendu, pas de GPU éveillé, pas de swapchain. Binaires release :
`lto = "fat"`, `opt-level = "s"`, `strip = true`. Bâti sur l'architecture de
[smooth](https://github.com/fursonek/smooth) (merci à ses auteurs) ; les crates dérivées de
smooth-core/platform/shell sont GPL-3.0, comme ce dépôt.

## La taskbar revient toujours

Avant de cacher quoi que ce soit, l'état d'origine est écrit dans un fichier. Tant qu'il
existe, la taskbar est à nous de restaurer : à la sortie, par le processus garde (détaché de
l'arbre de processus), ou au démarrage suivant. Tous les appels vers Explorer sont asynchrones :
un Explorer bloqué ne bloque jamais la barre. `homguyma.exe --restore` la ramène à tout moment.

## Compilation

```bash
cargo build --release          # homguyma.exe et homguyma-daemon.exe
cargo test -p homguyma-core    # les tests purs, sur n'importe quelle machine
```

Windows 10 (19041+) et 11 x64. Le flou acrylique réel est actif sur Windows 11 ; sur
Windows 10, le verre est teinté — honnête, pas de fausse transparence.

## Installation — juste un double-clic

Téléchargez `homguyma.exe` depuis la release et **double-cliquez** : la coque s'ouvre
immédiatement à côté de la barre Windows (mode essai, rien n'est caché). Rien à installer,
rien à exécuter d'autre — pas de PowerShell, pas de script, pas de ligne de commande.

Pour la garder après un redémarrage :

```text
homguyma.exe --install                  # copie dans %LOCALAPPDATA%\Programs\HomGuyma + raccourci
homguyma-daemon.exe --install-service   # (admin) service qui démarre avec la machine
```

Désinstallation : `homguyma.exe --uninstall` puis `homguyma-daemon.exe --remove-service` (admin).

## Ce qui change par rapport à la v1 (Electron)

- Plus de fenêtre isolée : la coque prend la place de la barre et du menu Démarrer ; le bureau
  reste celui de Windows, fourni par HomGuyma. Le service la lance à l'ouverture de session ;
  si le service est arrêté, un double-clic sur homguyma.exe la relance, et elle reste ouverte.
- Le lecteur audio de démonstration, les tuiles « visuelles seulement », les notifications de
  test et le réglage mort `barPosition` de la v1 ont été retirés.
- Licence : GPL-3.0 (dérivé de smooth).

## Sécurité et antivirus

Aucune injection de DLL, aucun hook clavier global, aucun accès réseau dans le code. Les
exécutables ne sont pas signés : SmartScreen peut le signaler au premier lancement
(« Informations complémentaires → Exécuter quand même ») ; c'est le seul coût de l'absence de
certificat Authenticode, achetable séparément.
