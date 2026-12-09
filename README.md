# Expérience Multimédia - SNAKE 3D
Auteur: Kendal Albert

## Prérequis

* `npm` (testé à la version 11.21.3)
* Typescript (`tsc`) > 5

## Utilisation

### Lancement
Depuis le dossier d'origine, lancer:
```
npm i
npm run build
```
Puis
```
npx serve .
```

La commande `npm run dev` regroupe `npm run build` et `npx serve .`
La commande `npm i` n'est nécessaire que pour la compilation en Typescript, le dossier `node_modules` n'est pas utilisé par le projet.

### Jeu
Placez l'une de vos mains, paume face à votre caméra.
L'angle de votre index par rapport au plafond détermine l'angle de la tête du serpent.

Pour une main droite:
* Pointé vers le haut: le serpent tourne à fond à droite
* Pointé vers le côté: le serpent tourne à fond à gauche

Et vice-versa pour une main gauche.

## Architecture

### /assets
Contient les médias (images, vidéos) utilisés par le projet.

### /src/display
Contient les fichiers Vue pour l'affichage réactif des composants du projet (scène three.js, capture webcam, textes extérieur à la scène three.js).

### /src/logic
Contient les fichiers de logique dont la logique de three.js.

### /index.html
Charge three.js et Vue.js via les CDNs appropriés.

### /package.json
Informe sur les versions des bibliothèques utilisées et les scripts de `npm run`.

Lancer `npm install` n'est pas nécessaire pour lancer l'application car elle utilise les CDNs, mais cela peut servir par exemple pour le type-checking sur VSCode.

### /tsconfig.json
Configuration pour Typescript.

## Fonctionnalités
* Une boucle principale suivant une pipeline Aquisition -> Interaction -> Rendu, où les deux premières phases utilisent les fonctions `update` des différents éléments personnalisés de la scène.
* Les seuls objets visibles de la scène sont des cubes, appelés "cells" dans le code, formant une grille 2D et pouvant chacun changer de couleur et de hauteur
* TextGeometry et Caméra suivant le serpent (aka le joueur) via un pivot
* Filtre bloom appliqué à la scène
* Audio spatial joué à la récupération des pièces
* Interface réactive avec affichage du dernier score et du meilleur score
* Utilisation d'un modèle MediaPipe pour contrôller le serpent, affichage de la main du modèle par-dessus la capture caméra
* Le jeu fonctionne pour les mains gauche et droite

## Technologies non utilisées
* Fichiers glTF
* Raycasting
* Shaders avancés
* VR
