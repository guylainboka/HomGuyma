<div align="center">

# HomGuyma

**Le launcher qui transforme votre bureau Windows en expérience professionnelle.**

Un seul installateur, une icône, et votre bureau devient un environnement en verre entièrement personnalisable — avec les vraies mesures de votre machine.

[![Release](https://img.shields.io/github/v/release/guylainboka/HomGuyma?style=flat-square&label=version)](https://github.com/guylainboka/HomGuyma/releases)
[![Build Windows](https://img.shields.io/github/actions/workflow/status/guylainboka/HomGuyma/release.yml?style=flat-square&label=build%20exe)](https://github.com/guylainboka/HomGuyma/actions/workflows/release.yml)
[![Plateforme](https://img.shields.io/badge/platform-Windows%2010%20%2F%2011-blue?style=flat-square)](https://github.com/guylainboka/HomGuyma/releases)

</div>

---

## Sommaire

1. [C'est quoi HomGuyma ?](#cest-quoi-homguyma-)
2. [Aperçu](#aperçu)
3. [Nouveautés v1.1.0](#nouveautés-v110)
4. [Fonctionnalités](#fonctionnalités)
5. [Installation](#installation)
6. [Premier démarrage](#premier-démarrage)
7. [Widget de télémétrie système](#widget-de-télémétrie-système)
8. [Thèmes et personnalisation](#thèmes-et-personnalisation)
9. [Données et confidentialité](#données-et-confidentialité)
10. [Architecture technique](#architecture-technique)
11. [Compiler depuis les sources](#compiler-depuis-les-sources)
12. [Publier une nouvelle version](#publier-une-nouvelle-version)
13. [Dépannage](#dépannage)
14. [Feuille de route](#feuille-de-route)
15. [Licence](#licence)

---

## C'est quoi HomGuyma ?

HomGuyma n'est **pas** un logiciel qui tourne à côté de Windows : c'est un **launcher d'expérience** dans l'esprit de [Windhawk](https://windhawk.net/) — mais à notre manière. Une seule installation suffit :

- vous double-cliquez sur l'icône **HomGuyma** (Bureau ou Menu Démarrer) ;
- une fenêtre native s'ouvre sur un **bureau en verre** : barre d'îlots supérieure, panneau d'accueil, réglages rapides, dock de démarrage ;
- quand vous fermez la fenêtre, **tout s'arrête** — aucun service, aucun processus résident, rien dans la barre des tâches.

L'application embarque son propre mini-serveur **à l'intérieur** du processus (Express + SQLite, lié uniquement à `127.0.0.1`) : vos réglages, réserves et tâches sont stockés localement, sans cloud.

## Aperçu

| Bureau sombre + widgets système réels | Page Thèmes |
| --- | --- |
| ![Bureau sombre avec widgets système](docs/screenshots/desktop-dark-system.jpg) | ![Page Thèmes](docs/screenshots/settings-themes.jpg) |

| Bureau clair | |
| --- | --- |
| ![Bureau clair](docs/screenshots/desktop-light.jpg) | |

## Nouveautés v1.1.0

- **Télémétrie système réelle** : CPU (usage live + historique 2 min), RAM, disque, réseau (IP, interfaces, nom de poste), batterie, utilisateur OS, uptime — finies les valeurs de démonstration.
- **Onglet « Système »** dans le panneau d'accueil : 6 widgets compacts alimentés par les vraies mesures.
- **8 thèmes professionnels** en un clic (Midnight Pro, Corporate Slate, Nord Blueprint, Aurora Émeraude, Cyber Ambre, Rose Exécutif, Océan Profond, Studio Magenta).
- **10 couleurs d'accent** + **couleur entièrement personnalisée** (pipette native).
- Batterie et réseau réels dans les réglages rapides.

Voir les [notes de version](https://github.com/guylainboka/HomGuyma/releases) pour le détail.

## Fonctionnalités

### Bureau d'expérience

- **Barre d'îlots supérieure** : logo, CPU live (sparkline), RAM (anneau), disque libre, horloge, météo, réglages rapides, thème, presse-papiers, applications récentes.
- **Panneau d'accueil** avec 4 onglets : Réserve (presse-papiers persistant), À faire, Alertes, Système.
- **Lecteur média** simulé avec barre de progression et minuteur Focus (5 / 15 / 25 min).
- **Dock Windows** : menu Démarrer stylisé, recherche d'applications.
- **Calendrier + agenda** réels avec ajout rapide (`déjeuner 13:00`).

### Personnalisation profonde

- 8 **thèmes professionnels** appliqués en un clic (thème + accent + fond + verre + filtres).
- 10 accents intégrés + **couleur personnalisée** quelconque.
- 22 fonds d'écran classés (Films & Séries, Gaming, Voitures, Anime, Tech & OS) + import de vos propres images.
- 5 presets d'image (Naturel, Net & Vif, Cinéma, Flou Gaussien, Profondeur Pro) avec contrôle fin du flou, contraste, saturation, vignette et assombrissement.
- Opacité du verre réglable, flou optique on/off, éclairage nocturne.

### Vie quotidienne

- **Réserve (presse-papiers)** : codes, textes, liens, couleurs, fichiers, images — épinglables.
- **À faire** et **agenda** persistés en SQLite.
- **Notifications** configurables (position, durée, son, masquage de l'aperçu).
- **Météo** locale par ville ou géolocalisation (cache hors ligne).
- **Sauvegardes** : export SQLite brut, export JSON, import JSON, réinitialisation.

## Installation

### Option A — Installateur (recommandé)

1. Téléchargez `HomGuyma-Setup-x.y.z.exe` depuis la [page Releases](https://github.com/guylainboka/HomGuyma/releases).
2. Exécutez-le : installation **par utilisateur**, aucun mot de passe administrateur requis.
3. Choisissez le dossier d'installation si vous le souhaitez (case à cocher).
4. Lancez HomGuyma depuis le **Bureau** ou le **Menu Démarrer**.
5. Pour désinstaller : Paramètres Windows → Applications → HomGuyma → Désinstaller.

### Option B — Portable (zéro installation)

1. Téléchargez `HomGuyma-x.y.z-portable.exe`.
2. Double-cliquez. C'est tout — l'expérience démarre immédiatement.

> Les deux versions sont signées par le même pipeline GitHub Actions (`windows-latest`) : le code que vous exécutez est construit directement depuis ce dépôt.

## Premier démarrage

1. **Assistant de bienvenue** : choisissez votre nom, votre thème et votre fond d'écran.
2. Les îlots système affichent les mesures de **votre** machine dès la première seconde.
3. Ouvrez le panneau d'accueil (logo HomGuyma ou horloge) et explorez l'onglet **Système**.
4. Ouvrez **Paramètres → Thèmes** et essayez un preset — tout est réversible.

## Widget de télémétrie système

L'API locale `GET /api/system` (uniquement `127.0.0.1`) expose :

| Mesure | Source | Exemple d'affichage |
| --- | --- | --- |
| CPU usage % + historique | `os.cpus()` échantillonné toutes les 2 s | Sparkline + `19%` |
| Modèle / cœurs / fréquence | `os.cpus()` | `2 cœurs · Intel Xeon · 2.40 GHz` |
| Mémoire | `os.totalmem()` / `os.freemem()` | `1.1 Go utilisées · 4 Go` |
| Disque (volume des données) | `fs.statfs()` | `7 Go libres · 11 Go` |
| Réseau | `os.networkInterfaces()` | `eth0 · IP 21.0.7.186` |
| Batterie | API Chromium (`navigator.getBattery`) | `100% · en charge` |
| Session | `os.userInfo()`, `os.uptime()`, `os.platform()` | `Linux x64 · allumé depuis 2 h` |

Les mêmes mesures alimentent la barre supérieure (CPU, RAM, disque) et les réglages rapides (batterie, interface réseau). Si une donnée n'existe pas (batterie sur PC fixe), le widget l'indique honnêtement au lieu d'inventer une valeur.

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

Chaque thème applique d'un coup : thème clair/sombre, couleur d'accent, fond d'écran, opacité du verre et les 5 filtres d'image. Vous pouvez ensuite tout affiner dans **Apparence** (10 accents + pipette personnalisée, opacité du verre de 35 % à 94 %) et **Fonds d'écran** (catégories, upload, filtres manuels).

## Données et confidentialité

- **Tout est local.** SQLite vit dans `%APPDATA%\HomGuyma\data` (desktop) ou à côté de l'exécutable (portable/dev).
- Le serveur embarqué écoute uniquement sur `127.0.0.1`, sur un **port aléatoire** à chaque lancement.
- La seule requête réseau optionnelle est la **météo** (service public open-meteo), déclenchée uniquement si vous renseignez une ville.
- Aucune télémétrie, aucun compte, aucune publicité.
- Exportez vos données à tout moment (SQLite ou JSON) depuis **Paramètres → Confidentialité**.

## Architecture technique

```
HomGuyma/
├─ electron/main.ts          # Processus principal : fenêtre native, instance unique,
│                            # données %APPDATA%, serveur embarqué sur port aléatoire
├─ server.ts                 # startServer() : Express (dev: Vite middleware / prod: dist/)
├─ server/
│  ├─ database.ts            # node:sqlite — config, clips, todos, events, notifications,
│  │                         # wallpapers personnalisés, cache météo, export/import
│  └─ system.ts              # Télémétrie réelle : CPU (sampler 2 s), RAM, disque, réseau,
│                            # utilisateur OS, uptime → GET /api/system
├─ src/                      # Interface React 19 + Tailwind 4 + TypeScript
│  ├─ components/smooth/     # Barre d'îlots, panneaux, réglages, thèmes
│  ├─ data/smoothData.ts     # Config par défaut, fonds, thèmes professionnels
│  └─ utils/systemInfo.ts    # Hook useSystemInfo (poll 2,5 s) + batterie Chromium
├─ build/icon.ico            # Icône Windows
├─ electron-builder.yml      # Cibles NSIS (installateur) + portable
└─ .github/workflows/release.yml  # Build Windows automatique sur tag v*
```

- **Pile** : React 19, Vite 8, Tailwind 4, TypeScript, Express 4, `node:sqlite`, Electron 38, electron-builder 26.
- **Bundle main** : esbuild CJS (`dist-electron/main.cjs`) — le serveur vit dans le processus principal, rien ne tourne à côté.
- **Modèle launcher** : fenêtre fermée = tout est arrêté ; second lancement = la fenêtre existante reprend le focus.

## Compiler depuis les sources

Prérequis : **Node.js 22+** (Node 24 testé) et npm.

```bash
git clone https://github.com/guylainboka/HomGuyma.git
cd HomGuyma
npm install

npm run lint        # vérification TypeScript (tsc --noEmit)
npm run build       # build du renderer (vite)
npm run dev         # lancer la version web sur http://localhost:3000

npm run app:build   # build complet Windows : renderer + bundle main + Setup + portable
```

Les exécutables produits arrivent dans `release/` :

- `HomGuyma-Setup-<version>.exe` — installateur NSIS par utilisateur ;
- `HomGuyma-<version>-portable.exe` — version portable autonome.

> Sous Linux, le build Windows passe par le pipeline GitHub Actions (voir ci-dessous) ou via Wine ; en local sur Windows, `npm run app:build` suffit.

## Publier une nouvelle version

Le pipeline est automatique :

```bash
npm version patch   # ou minor / major
git push --follow-tags
```

À chaque tag `v*` :

1. GitHub Actions démarre une machine `windows-latest` ;
2. `npm ci` puis `npm run app:build` (renderer + bundle + NSIS + portable) ;
3. une release GitHub est créée avec `HomGuyma-Setup-<v>.exe`, `HomGuyma-<v>-portable.exe` **et ce README** en pièce jointe ;
4. les notes de version sont générées automatiquement.

Le README de ce dépôt fait foi pour chaque release : il est mis à jour **avant** le tag et joint à la release.

## Dépannage

| Problème | Solution |
| --- | --- |
| L'îlot CPU affiche `···` | Le sampler a besoin de ~2 s au démarrage ; si cela persiste, vérifiez que l'antivirus ne bloque pas le port local. |
| Batterie « non exposée » | Normal sur PC fixe ; sur portable, Chromium doit exposer l'API batterie. |
| La fenêtre ne s'ouvre pas | Relancez l'exe ; un seul lancement est autorisé (instance unique). |
| Météo indisponible | Vérifiez la ville dans Paramètres → Général ; la météo est la seule fonctionnalité en ligne. |
| Réinitialiser tout | Paramètres → Confidentialité → Réinitialiser (ou supprimez `%APPDATA%\HomGuyma\data`). |

## Feuille de route

- [ ] Mods à la Windhawk : panneau de mods activables (dock central, effets de focus…)
- [ ] Widgets réorganisables (glisser-déposer dans le panneau d'accueil)
- [ ] Historique CPU/RAM étendu (1 h) + températures quand exposées
- [ ] Thèmes utilisateur sauvegardés (créer / renommer / partager en JSON)
- [ ] Multi-écrans : position et échelle par écran
- [ ] Version portable auto-mise-à-jour depuis les releases GitHub

## Licence

Projet personnel ouvert : le code de ce dépôt est librement réutilisable pour vos propres expérimentations. Les fonds d'écran tiers restent la propriété de leurs auteurs respectifs et sont fournis à titre d'illustration.
