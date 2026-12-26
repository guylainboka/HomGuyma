<div align="center">

# HomGuyma

**Un launcher gratuit qui installe votre bureau Windows tel que vous l'avez choisi.**

Installez-le une fois : HomGuyma démarre avec votre session Windows et remplace votre écran de travail par un bureau en verre — barre d'îlots, menu Démarrer, panneau d'accueil, réglages rapides — avec un vrai backend local (Express + SQLite) qui lance vos applications et garde vos données sur votre PC.

[![Release](https://img.shields.io/github/v/release/guylainboka/HomGuyma?style=flat-square&label=version)](https://github.com/guylainboka/HomGuyma/releases)
[![Build Windows](https://img.shields.io/github/actions/workflow/status/guylainboka/HomGuyma/release.yml?style=flat-square&label=build%20exe)](https://github.com/guylainboka/HomGuyma/actions/workflows/release.yml)
[![Plateforme](https://img.shields.io/badge/platform-Windows%2010%20%2F%2011-blue?style=flat-square)](https://github.com/guylainboka/HomGuyma/releases)

</div>

---

## Sommaire

1. [C'est quoi HomGuyma ?](#cest-quoi-homguyma-)
2. [Aperçu](#aperçu)
3. [Comportement du launcher](#comportement-du-launcher)
4. [Fonctionnalités](#fonctionnalités)
5. [Réel et simulé : ce que fait HomGuyma](#réel-et-simulé--ce-que-fait-homguyma)
6. [Backend réel, multi-utilisateur](#backend-réel-multi-utilisateur)
7. [Installation](#installation)
8. [Télémétrie système](#télémétrie-système)
9. [Thèmes et personnalisation](#thèmes-et-personnalisation)
10. [Données et confidentialité](#données-et-confidentialité)
11. [Architecture technique](#architecture-technique)
12. [Compiler depuis les sources](#compiler-depuis-les-sources)
13. [Publier une nouvelle version](#publier-une-nouvelle-version)
14. [Dépannage](#dépannage)
15. [Ce qui change en 1.2.0](#ce-qui-change-en-120)
16. [Licence et fonds d'écran](#licence-et-fonds-décran)

---

## C'est quoi HomGuyma ?

HomGuyma est un **launcher** pour Windows, dans l'esprit de [Windhawk](https://windhawk.net/) : vous installez le logiciel une fois, vous le lancez une fois, et à partir de là **votre expérience Windows devient HomGuyma**.

- **Il démarre avec Windows.** À la première ouverture, la version installée s'inscrit elle-même dans le démarrage automatique de votre session (`HKCU\Software\Microsoft\Windows\CurrentVersion\Run`, pour votre utilisateur uniquement). Quand vous allumez le PC et ouvrez votre session, HomGuyma se lance tout seul : vous n'avez plus rien à cliquer.
- **Il reste tant que Windows tourne.** Fermer la fenêtre ne l'arrête pas : HomGuyma se range dans la zone de notification et rouvre en un clic. Il se ferme en même temps que Windows (arrêt ou déconnexion de la session).
- **Vous restez maître du démarrage automatique.** Un réglage dans Paramètres → Général, ou la case du menu de la zone de notification, le désactive ; HomGuyma ne réactive jamais une entrée que vous avez désactivée dans le Gestionnaire des tâches.
- **C'est un vrai launcher avec un vrai backend.** Le menu Démarrer lance vos vraies applications Windows (Explorateur, Bloc-notes, Calculatrice, Paint, Terminal, Microsoft Edge), la recherche ouvre le web dans votre navigateur, et les applications récentes sont celles que vous avez réellement lancées.
- **Plusieurs utilisateurs, un PC.** L'installation, les données et le démarrage automatique sont propres à chaque compte Windows.
- **Gratuit, sans inscription.** Pas de compte, pas d'identifiant, pas de télémétrie, pas de publicité.

HomGuyma n'est **pas** un remplacement de l'Explorateur Windows : c'est un programme normal, en Electron, qui s'installe sans droits administrateur et se désinstalle proprement. Aucun service système, aucun pilote, aucun processus Rust : tout tient dans un seul exécutable.

## Aperçu

| Panneau d'accueil, onglet Système | Paramètres, page Thèmes |
| --- | --- |
| ![Panneau d'accueil avec les mesures du PC](docs/screenshots/desktop-dark-system.jpg) | ![Page Thèmes](docs/screenshots/settings-themes.jpg) |

| Menu Démarrer et recherche | |
| --- | --- |
| ![Menu Démarrer en thème clair](docs/screenshots/desktop-light.jpg) | |

> Captures prises sur la version de développement (Linux). Sous Windows, les îlots affichent les mesures de votre propre PC et les applications listées s'ouvrent réellement.

## Comportement du launcher

| Étape | Ce qui se passe réellement |
| --- | --- |
| Installation | Installateur par utilisateur (`HomGuyma-Setup-x.y.z.exe`), sans mot de passe administrateur. Raccourcis sur le Bureau et dans le Menu Démarrer. |
| Premier lancement | Assistant de bienvenue (votre nom, thème, fond d'écran). La version **installée** s'inscrit au démarrage de la session ; la version **portable** ne le fait pas d'elle-même (un fichier qu'on peut déplacer ou supprimer ne doit pas laisser d'entrée orpheline). |
| Session suivante | Windows lance HomGuyma dès l'ouverture de la session. Un seul HomGuyma par utilisateur : le relancer ramène la fenêtre existante. |
| Croix de fermeture | La fenêtre se masque ; HomGuyma continue dans la zone de notification (clic gauche : rouvrir ; clic droit : *Ouvrir HomGuyma*, *Démarrer avec Windows*, *Quitter HomGuyma*). |
| Arrêt ou déconnexion | HomGuyma se ferme avec la session Windows, proprement. |
| Désactivation | Paramètres → Général → **Démarrer avec Windows**, ou la case du menu de la zone de notification. L'entrée de registre est retirée. |
| Désinstallation | Le désinstallateur retire aussi l'entrée de démarrage automatique. |

## Fonctionnalités

### Launcher

- **Menu Démarrer** : applications épinglées, applications récentes (réelles), liste « Toutes les applis », pied de page (presse-papiers, Paramètres, session, alimentation).
- **Recherche** : recherche locale des applications ; « Rechercher sur le web » ouvre la requête dans votre navigateur par défaut (Bing).
- **Lancement réel** d'Explorateur de fichiers, Bloc-notes, Calculatrice, Paint, Windows Terminal (ou PowerShell) et Microsoft Edge.
- **Démarrage avec Windows** en un clic, mémorisé dans la base locale.

### Bureau d'expérience

- **Barre d'îlots** (en bas par défaut, déplaçable en haut) : logo, CPU en direct, RAM, disque libre, horloge, météo, réglages rapides, thème, presse-papiers, applications récentes, bouton **Démarrer**.
- **Panneau d'accueil** : Réserve (presse-papiers persistant), À faire, Alertes, Système, plus un calendrier-agenda avec ajout rapide (`déjeuner 13:00`) et un minuteur (5 min, 15 min, Focus 25) qui vous prévient à la fin.
- **Réglages rapides** : luminosité, volume, mode d'énergie, thème clair/sombre, mode nuit, fond d'écran.
- **Météo** réelle par ville (Open-Meteo), avec copie locale pour les sessions suivantes ; hors connexion, l'îlot affiche `–°` au lieu d'une valeur inventée.
- **Notifications** configurables (position, durée, son, aperçu masqué).

### Personnalisation

- 8 **thèmes professionnels** en un clic, 10 couleurs d'accent + couleur personnalisée.
- 22 fonds d'écran classés + import de vos propres images.
- 5 réglages d'image (flou, contraste, saturation, vignette, assombrissement) et opacité du verre de 35 % à 94 %.

## Réel et simulé : ce qui fait HomGuyma

HomGuyma affiche ce qui est vrai et le dit quand ça ne l'est pas.

| Élément | État |
| --- | --- |
| CPU, RAM, disque, réseau, batterie, session | **Réel** — mesuré sur votre PC (voir [Télémétrie système](#télémétrie-système)). |
| Ouvrir les applications Windows, recherche web | **Réel** (version installée ou portable sous Windows). |
| Applications récentes | **Réelles** — seules les applications réellement lancées y figurent. |
| Réserve, À faire, agenda, notifications, minuteur | **Réels** — enregistrés dans la base locale ; aucune donnée d'exemple n'est créée à l'installation. |
| Démarrage avec Windows | **Réel** — entrée `Run` de votre session Windows. |
| Tuiles Wi-Fi, Bluetooth, Son, Énergie, Diffuser, Accès | **Visuels** — elles changent l'affichage d'HomGuyma, pas le matériel : le survol de chaque tuile le rappelle. |
| Mode nuit, luminosité | **Visuels** — teinte et éclairage de la fenêtre HomGuyma. |
| Lecteur audio | **Démonstration** (étiqueté « Démo ») : HomGuyma ne lit pas le son de votre PC. |
| Capture d'écran, pipette, verrouillage, options d'arrêt | **Indisponibles** : HomGuyma le dit et vous renvoie à Windows. |

## Backend réel, multi-utilisateur

Chaque exécutable embarque un serveur local (Express) et une base SQLite (`node:sqlite`). Il écoute uniquement sur `127.0.0.1`, sur un **port aléatoire** à chaque lancement, et n'accepte que les requêtes venant de la fenêtre HomGuyma.

| Route | Rôle |
| --- | --- |
| `GET /api/system` | Mesures de la machine (CPU, RAM, disque, réseau, batterie, session) |
| `GET` / `PUT /api/app/launcher` | État et réglage du démarrage avec Windows |
| `POST /api/apps/launch` | Lancer une application (identifiant validé contre une liste fixe) |
| `POST /api/apps/search` | Recherche web dans le navigateur par défaut |
| `GET /api/db/state`, `/api/db/info` | Contenu et informations de la base locale |
| `PUT /api/db/config` | Enregistrer les réglages |
| `PUT /api/db/recent-apps`, `/api/db/weather-cache` | Applications récentes, copie de la météo |
| `POST` / `PATCH` / `DELETE /api/db/todos`, `events`, `notifications`, `clips` | À faire, agenda, alertes, réserve |
| `POST` / `DELETE /api/db/wallpapers` | Vos propres fonds d'écran |
| `GET /api/db/export-sqlite`, `export-json`, `POST import-json`, `reset` | Sauvegardes, restauration, réinitialisation |

**Multi-utilisateur** : l'installation est par utilisateur, la base vit dans `%APPDATA%` de chaque compte et l'entrée de démarrage est écrite dans la ruche `HKCU` de ce compte. Deux comptes Windows sur le même PC ont chacun leur HomGuyma, leurs réglages et leurs données.

## Installation

### Option A — Installateur (recommandé)

1. Téléchargez `HomGuyma-Setup-x.y.z.exe` sur la [page Releases](https://github.com/guylainboka/HomGuyma/releases).
2. Exécutez-le : installation **par utilisateur**, sans mot de passe administrateur ; le dossier d'installation se choisit si vous le souhaitez.
3. Lancez HomGuyma une seule fois : il s'inscrit au démarrage de votre session.
4. Pour le retirer : Paramètres Windows → Applications → HomGuyma → Désinstaller.

### Option B — Portable (sans installation)

1. Téléchargez `HomGuyma-x.y.z-portable.exe` et placez-le dans un dossier fixe.
2. Double-cliquez. Le démarrage automatique est **désactivé par défaut** : activez-le dans Paramètres → Général s'il reste à cet emplacement.

> **Fichier non signé.** Les exécutables produits par ce dépôt ne sont pas signés numériquement (aucun certificat de signature de code). Windows SmartScreen affiche donc « Windows a protégé votre ordinateur » : cliquez sur **Plus d'infos** → **Exécuter quand même** — uniquement pour un fichier téléchargé depuis la page Releases de ce dépôt.

Les deux fichiers sont construits par GitHub Actions (`windows-latest`) à partir des sources de ce dépôt ; le même pipeline lance l'exécutable portable et vérifie fenêtre, API, réglages et menu Démarrer avant de publier.

## Télémétrie système

L'API locale `GET /api/system` alimente la barre d'îlots, les réglages rapides et l'onglet Système :

| Mesure | Source | Exemple d'affichage |
| --- | --- | --- |
| CPU : usage, historique 2 min, cœurs, fréquence | `os.cpus()`, échantillonné toutes les 2 s | `21%` + sparkline |
| Mémoire | `os.totalmem()` / `os.freemem()` | `35%` |
| Disque (volume des données) | `fs.statfs()` | `7 Go libres` |
| Réseau | `os.networkInterfaces()` | interface, IP, nom du poste |
| Batterie | API batterie de Chromium | `78% · en charge` |
| Session | `os.userInfo()`, `os.uptime()`, `os.platform()` | utilisateur, allumé depuis |

Si une donnée n'existe pas (batterie sur PC fixe, température), le widget l'indique : aucune valeur n'est inventée.

## Thèmes et personnalisation

| Thème | Ambiance |
| --- | --- |
| Midnight Pro | Verre sombre violet, profondeur cinéma |
| Corporate Slate | Clair, ardoise neutre, rendu naturel |
| Nord Blueprint | Cyan technique, bokeh studio |
| Aurora Émeraude | Vert néon net et éclatant |
| Cyber Ambre | Ambre chaud, contraste profond |
| Rose Exécutif | Clair élégant, rose aurore |
| Océan Profond | Bleu azur derrière verre dépoli |
| Studio Magenta | Fuchsia créatif, ambiance scène |

Chaque thème applique d'un coup le mode clair ou sombre, l'accent, le fond d'écran, l'opacité du verre et les réglages d'image. Tout se raffine ensuite dans **Apparence**, **Fonds d'écran** et **Barre d'îlots**. Réglages par défaut : thème clair, accent violet, fond « Windows 10 Remix », ville Paris.

Les dix pages de Paramètres : Général, Apparence, Thèmes, Fonds d'écran, Barre d'îlots, Panneau d'accueil, Démarrer & recherche, Notifications, Confidentialité, À propos.

## Données et confidentialité

- **Tout est local.** La base est `%APPDATA%\HomGuyma\data\homguy.db` (fichier conservé sous ce nom pour la migration depuis HomGuy, ancien nom du projet).
- **Gratuit, sans inscription** : aucun compte, aucun identifiant, aucune inscription, aucune télémétrie, aucune publicité.
- **Réseau** : uniquement la **météo** (Open-Meteo, service public sans clé : `api.open-meteo.com` et `geocoding-api.open-meteo.com`) et la **recherche web** / les liens que vous ouvrez vous-même dans votre navigateur. Les polices sont embarquées : la fenêtre ne charge rien d'autre.
- **Une seule fenêtre parle à la base** : le serveur local refuse les requêtes d'une autre origine.
- **Sauvegardes** : export SQLite ou JSON, import JSON, réinitialisation, depuis Paramètres → Confidentialité.
- **Aucune donnée d'exemple** : une installation neuve ne crée ni historique, ni tâche, ni rendez-vous, ni message inventé — juste une notification de bienvenue. En mettant à jour depuis la version 1.1.0, les éléments de démonstration introduits par les anciennes versions sont retirés une seule fois, uniquement s'ils n'ont pas été modifiés ; ce que vous aviez épinglé ou coché est conservé.

## Architecture technique

```
HomGuyma/
├─ electron/main.ts          # Processus principal : fenêtre native, instance unique,
│                            # zone de notification, fermeture avec la session Windows,
│                            # serveur embarqué sur port aléatoire, test de fumée
├─ electron/launcher.ts      # Pont Windows : démarrage de session (HKCU Run),
│                            # lancement des applications, recherche web
├─ server.ts                 # startServer() : Express (dev: Vite / prod: dist/)
├─ server/
│  ├─ database.ts            # node:sqlite — config, clips, tâches, agenda, notifications,
│  │                         # fonds perso, recents, cache météo, export/import
│  └─ system.ts              # Télémétrie réelle : CPU (2 s), RAM, disque, réseau, session
├─ src/                      # Interface React 19 + Tailwind 4 + TypeScript
│  ├─ components/smooth/     # Barre d'îlots, panneaux, réglages, thèmes
│  ├─ data/smoothData.ts     # Config par défaut, thèmes, fonds d'écran
│  └─ utils/                 # localDb (API), systemInfo, météo
├─ build/installer.nsh       # Désinstallateur : retire l'entrée de démarrage
├─ electron-builder.yml      # Cibles NSIS (installateur) + portable, x64
└─ .github/workflows/release.yml  # Build Windows, test de fumée, release
```

- **Pile réelle** : Electron 38, React 19, Vite 8, Tailwind 4, TypeScript, Express 4, `node:sqlite`, electron-builder 26. **Aucun Rust, aucun Tauri, aucun service LocalSystem, aucun pilote.**
- **Processus** : le processus principal Electron héberge le serveur Express (bundlé en un fichier par esbuild) ; l'interface est rendue dans la fenêtre, en mode sandbox. Rien ne tourne à côté de l'exécutable.
- **Sécurité** : le rendu est sandboxé, l'API n'écoute que sur `127.0.0.1`, les identifiants d'application sont validés contre une liste fixe, et la recherche web n'ouvre qu'une adresse figée.

## Compiler depuis les sources

Prérequis : **Node.js 22+** (Node 24 testé) et npm.

```bash
git clone https://github.com/guylainboka/HomGuyma.git
cd HomGuyma
npm install

npm run lint        # vérification TypeScript (tsc --noEmit)
npm run build       # build de l'interface (vite)
npm run dev         # version web sur http://localhost:3000

npm run app:build   # build Windows complet : interface + bundle + Setup + portable
```

Les exécutables arrivent dans `release/` : `HomGuyma-Setup-<version>.exe` (installateur NSIS par utilisateur) et `HomGuyma-<version>-portable.exe`. Sous Linux, le build Windows passe par le pipeline GitHub Actions ou par Wine.

## Publier une nouvelle version

```bash
npm version minor     # ou patch / major — le numéro est dans package.json
git push --follow-tags
```

À chaque tag `v*` :

1. GitHub Actions démarre une machine `windows-latest` ;
2. `npm ci`, `npm run lint`, `npm run app:build` (interface + bundle + NSIS + portable) ;
3. le **test de fumée** lance le portable : fenêtre, API, accents, lancement réel d'une application, recherche web, menu Démarrer, captures d'écran ;
4. une release GitHub est créée avec `HomGuyma-Setup-<v>.exe`, `HomGuyma-<v>-portable.exe` et ce README en pièce jointe.

Chaque envoi sur `main` construit et teste aussi les deux exécutables (artefacts conservés 14 jours). Le README doit donc être mis à jour **avant** de poser le tag.

## Dépannage

| Problème | Solution |
| --- | --- |
| HomGuyma ne démarre pas avec Windows | Paramètres → Général → activez « Démarrer avec Windows ». S'il est déjà activé mais ne lance rien, regardez le Gestionnaire des tâches → Applications de démarrage : HomGuyma ne réactive jamais une entrée que vous y avez désactivée. |
| La fenêtre ne répond plus à la croix | C'est le comportement du launcher : la croix masque la fenêtre. Pour tout arrêter : clic droit sur l'icône de la zone de notification → *Quitter HomGuyma*. |
| « Ouverture des applications disponible sous Windows » | Normal : le lancement d'applications ne fonctionne que dans l'exécutable Windows, pas dans la version web de développement. |
| L'îlot météo affiche `–°` | La météo n'a pas pu être récupérée : vérifiez la connexion, puis cliquez sur l'actualisation. Aucune valeur n'est affichée à la place. |
| SmartScreen bloque l'installateur | Voir [Installation](#installation) : fichier non signé, téléchargé uniquement depuis ce dépôt. |
| L'îlot CPU affiche `···` | Le sampler a besoin de ~2 s au premier lancement. |
| Batterie « non exposée » | Normal sur PC fixe. |
| Réinitialiser tout | Paramètres → Confidentialité → Réinitialiser (ou supprimez `%APPDATA%\HomGuyma\data`). |

## Ce qui change en 1.2.0

- **Vrai launcher** : démarrage automatique avec la session Windows, résidence dans la zone de notification, fermeture avec Windows, désinscription propre à la désinstallation.
- **Vrais lancements** d'applications Windows, **vraie recherche web**, applications récentes **réelles**.
- **Plus aucune donnée inventée** : ni code de vérification, ni rendez-vous, ni message, ni historique fictif ; la météo affiche `–°` hors ligne au lieu d'une température d'exemple ; le lecteur audio est étiqueté « Démo » ; les notifications de test sont celles d'HomGuyma.
- **Données d'exemple retirées** automatiquement (et une seule fois) pour ceux qui mettent à jour depuis 1.1.0.
- **Polices embarquées** : plus aucun appel vers Google Fonts.
- **Sécurité** : rendu sandboxé, vérification de l'en-tête `Host`, identifiants d'application validés, adresse de recherche web figée.
- **Interface** : barre « Démarrer » qui ne sort plus de l'écran, panneau d'accueil défilant, textes qui ne sont plus coupés.
- **Dépôt nettoyé** : dossiers de maquette et fichiers obsolètes retirés, fonds d'écran rangés dans `public/assets/wallpapers/`, build Windows avec test de fumée.
- **Marque** : le projet s'appelle HomGuyma (anciennement HomGuy) ; la base de données garde son nom de fichier `homguy.db` pour ne rien perdre.

## Licence et fonds d'écran

HomGuyma est **gratuit et sans inscription**. Aucune licence formelle n'est encore associée au code de ce dépôt : il est publié sur GitHub à titre de projet personnel, et son auteur doit choisir une licence (MIT conseillée) pour qu'il soit juridiquement réutilisable.

Les fonds d'écran fournis sont des images trouvées sur Internet, dont plusieurs inspirées de franchises (films, séries, jeux, anime) ou issues de la presse ; **ils restent la propriété de leurs auteurs** et ne sont pas couverts par la licence du code. Avant une diffusion publique large, remplacez-les par vos propres images ou des fonds libres de droits.
