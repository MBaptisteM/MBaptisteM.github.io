# Nuit du Code — version JavaScript

Le jeu (même logique, mêmes sprites, 128x128 px, 30 images/s) est réécrit en JavaScript pur : **aucune dépendance, aucun serveur nécessaire**.
Double-clique sur `games/nuit-du-code/index.html` et joue. Il fonctionne aussi dans la borne d'arcade du portfolio.

## Fichiers

```
games/nuit-du-code/
  index.html   page (fond de verdure dessiné avec les tuiles du jeu, flèches tactiles)
  game.js      le jeu, port fidèle de main.py
  data.js      sprites + niveau extraits de 4.pyxres (généré)
  main.py      jeu Pyxel d'origine, conservé tel quel
  4.pyxres     ressources d'origine
```

Avec `?embed=1` l'écran remplit toute la fenêtre (c'est ce que fait la borne du site). Les décors du site sont dans `assets/img/ndc/`.

Le jeu ne démarre que lorsqu'on clique (ou touche) l'écran, ou appuie sur une touche de jeu.
Dans le portfolio, il n'est chargé que si le visiteur clique sur « PRESS START ».

## Contrôles

- Clavier : Q / D (ou ← →) pour bouger, Espace (ou ↑) pour sauter. Entrée / R pour rejouer.
- Mobile : flèches ◀ ▶ et bouton ▲ sous l'écran carré (multi-touch). Dans le site, bouton « RETOUR » en plein écran. Toucher l'écran de fin rejoue.
