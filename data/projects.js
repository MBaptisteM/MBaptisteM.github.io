// To add a project: copy a block, edit it, place it anywhere in the list.
// scene: terminal | kingdom | dispatch | ocr | forest | arcade | generic  (each one is a different mini-site, see js/scenes/)
// captions: optional, one label per image. play: optional playable game shown in the arcade scene (see games/README.md)
// theme: colors used to tint the menu while this project is on screen
// finale: optional closing line some scenes display
// page: path of the project's own page once it exists (null for now)
DATA.projects = [
  {
    id: "jarvis",
    thumb: "https://raw.githubusercontent.com/MBaptisteM/Jarvis/main/JarvisLogo.png",
    thumbFallback: "assets/img/sat-jarvis.svg",
    scene: "terminal",
    theme: { bg: "#030b17", fg: "#d2eaff", accent: "#5cb8ff" },
    title: "Jarvis",
    kind: { fr: "Open source · C", en: "Open source · C" },
    tagline: {
      fr: "Le bot qui met de l'ordre dans le travail des élèves.",
      en: "The bot that keeps students' work in order."
    },
    description: {
      fr: "Bot open source écrit en C pour les élèves de l'EPITA. Il gère les arborescences de fichiers et aide à sauvegarder le travail.",
      en: "Open source bot written in C for EPITA students. It manages file trees and helps back up their work."
    },
    ascii: [
      "     ██╗ █████╗ ██████╗ ██╗   ██╗██╗███████╗",
      "     ██║██╔══██╗██╔══██╗██║   ██║██║██╔════╝",
      "     ██║███████║██████╔╝██║   ██║██║███████╗",
      "██   ██║██╔══██║██╔══██╗╚██╗ ██╔╝██║╚════██║",
      "╚█████╔╝██║  ██║██║  ██║ ╚████╔╝ ██║███████║",
      " ╚════╝ ╚═╝  ╚═╝╚═╝  ╚═╝  ╚═══╝  ╚═╝╚══════╝"
    ],
    demo: [
      { cmd: "jarvis ls", out: ["EPITA-TPs/", "├── S3/", "│   ├── B5/", "│   │   ├── 205-p-05-Name-concept1-concept2/", "│   │   └── 205-p-06-Name-concept1-concept2/", "│   │", "│   └── B6/", "│       └── 206-p-01-Name-concept1-concept2/", "│", "└── Others/", "    └── repository-whose-course-cannot-be-deduced/"] },
      { cmd: "jarvis push", out: ["[ok] saved to EPITA-TPs on GitHub"] }
    ],
    tags: ["C", "Open source", "BASH", "EPITA"],
    images: ["assets/img/jarvis.svg"],
    video: "https://mbaptistem.github.io/Jarvis/videos/jarvis_0_why.mp4",
    site: { label: "Documentation", url: "https://mbaptistem.github.io/Jarvis/" },
    links: [{ label: "GitHub", url: "https://github.com/MBaptisteM/Jarvis" }],
    page: null
  },
  {
    id: "idle-kingdom",
    thumb: "assets/img/idle-1.webp",
    scene: "kingdom",
    theme: { bg: "#e6d3a3", fg: "#3a2412", accent: "#9b2417" },
    title: "Idle Kingdom",
    kind: { fr: "Jeu mobile · Idle game", en: "Mobile game · Idle game" },
    tagline: {
      fr: "Un jeu mobile médiéval que j'ai développé en solo.",
      en: "A medieval mobile game that I developed solo."
    },
    description: { fr: "Un idle game médiéval sur téléphone. On améliore ses compétences (dégâts au clic, taux de drop des objets, argent gagné ou généré), on combat des monstres pour libérer le royaume et on ouvre des coffres : leurs objets, de plusieurs types et raretés, s'offrent aux héros. On débloque des héros aux capacités spéciales, puis on affronte un boss avec toute son équipe pour décrocher le meilleur score et grimper au classement mondial.", en: "A medieval idle game for phones. Players upgrade their skills (click damage, item drop rate, money earned or generated), fight monsters to free the kingdom and open chests holding items of many types and rarities to give to their heroes. They unlock heroes with special abilities, then take on a boss with the whole team to set the best score and climb the world ranking." },
    tags: ["Mobile", "Idle game", "C#", "Unity"],
    images: ["assets/img/idle-1.webp", "assets/img/idle-2.webp", "assets/img/idle-3.webp", "assets/img/idle-4.webp", "assets/img/idle/items.webp", "assets/img/idle/leaderboard.webp"],
    captions: [
      { fr: "Le camp des héros", en: "The heroes' camp" },
      { fr: "Améliorations", en: "Upgrades" },
      { fr: "Choix du héros", en: "Hero selection" },
      { fr: "Combat sur la plage", en: "Fight on the beach" },
      { fr: "Objets et forge", en: "Items and forge" },
      { fr: "Classement", en: "Leaderboard" }
    ],
    // Clips animés des personnages du jeu
    heroes: [
      { name: { fr: "Guerrier", en: "Warrior" }, src: "assets/img/idle/heroes/warrior.webp" },
      { name: { fr: "Chevalier", en: "Knight" }, src: "assets/img/idle/heroes/warrior2.webp" },
      { name: { fr: "Archer", en: "Archer" }, src: "assets/img/idle/heroes/bowman.webp" },
      { name: { fr: "Magicien", en: "Wizard" }, src: "assets/img/idle/heroes/wizard.webp" },
      { name: { fr: "Mage", en: "Mage" }, src: "assets/img/idle/heroes/mage.webp" },
      { name: { fr: "Paladin", en: "Paladin" }, src: "assets/img/idle/heroes/paladin.webp" }
    ],
    monsters: [
      { name: { fr: "Sanglier", en: "Boar" }, src: "assets/img/idle/monsters/boar.webp" },
      { name: { fr: "Fantôme", en: "Ghost" }, src: "assets/img/idle/monsters/ghost.webp" },
      { name: { fr: "Géant", en: "Giant" }, src: "assets/img/idle/monsters/giant.webp" },
      { name: { fr: "Mimic", en: "Mimic" }, src: "assets/img/idle/monsters/mimic.webp" },
      { name: { fr: "Champignon", en: "Mushroom" }, src: "assets/img/idle/monsters/mushroom.webp" }
    ],
    links: [{ label: "GitHub", url: "https://github.com/MBaptisteM/Idle-Kingdom" }],
    page: null
  },
  {
    id: "drone-defense",
    thumb: "assets/img/drone-hackathon.png",
    venue: "assets/img/grand-palais.svg",
    site: { label: { fr: "Site officiel", en: "Official website" }, url: "https://www.agorize.com/fr/challenges/drone-defense-hackathon" },
    scene: "dispatch",
    theme: { bg: "#0c0717", fg: "#eee4ff", accent: "#c4a1ff" },
    title: "Drone Defense",
    kind: { fr: "Hackathon · Demi-finale", en: "Hackathon · Semi-finalist" },
    tagline: {
      fr: "Livrer quand les routes ne sont plus là.",
      en: "Delivering when the roads are gone."
    },
    description: {
      fr: "Hackathon autour des drones au Grand Palais. Notre projet : la livraison en situation de crise, avec des trajets de drones optimisés. Mon équipe a atteint la demi-finale.",
      en: "A drone hackathon at the Grand Palais. Our project: delivery in a crisis situation, with optimized drone routes. My team reached the semi-finals."
    },
    finale: { fr: "Demi-finale atteinte", en: "Semi-final reached" },
    tags: [{ fr: "Optimisation de graphes", en: "Graph optimization" }, { fr: "Logistique de crise", en: "Crisis logistics" }, "C"],
    images: ["assets/img/grand-palais.svg"],
    links: [{ label: "GitHub", url: "https://github.com/MBaptisteM/artefac-drone-defense" }],
    page: null
  },
  {
    id: "ocr",
    thumb: "assets/img/ocr/thumb.webp",
    scene: "ocr",
    theme: { bg: "#ece0c5", fg: "#141d4f", accent: "#0b24bd" },
    title: { fr: "OCR résolveur de mots mêlés", en: "OCR Word Solver" },
    short: "OCR",
    kind: { fr: "OCR en C · Projet EPITA à quatre", en: "OCR in C · EPITA team of four" },
    tagline: { fr: "Une OCR lit chaque caractère de l'image, puis la grille se résout.", en: "An OCR reads every character in the picture, then the grid gets solved." },
    // the four stages, in the order the animation plays them
    stages: [
      { name: { fr: "Prétraitement", en: "Preprocessing" }, text: { fr: "L'image est redressée, passée en noir et blanc et rendue plus nette.", en: "The picture is straightened, turned black and white and made sharper." } },
      { name: { fr: "Extraction", en: "Extraction" }, text: { fr: "Les éléments parasites sont écartés, puis chaque lettre est détectée et séparée.", en: "Stray marks are removed, then each letter is detected and separated." } },
      { name: { fr: "OCR", en: "OCR" }, text: { fr: "Un réseau de neurones transforme chaque image de lettre en caractère.", en: "A neural network turns each letter image into a character." } },
      { name: { fr: "Solveur", en: "Solver" }, text: { fr: "Une fois tous les éléments réunis, il résout la grille.", en: "Once it has all the pieces, it solves the grid." } }
    ],
    tags: [],
    shots: "assets/img/ocr/",
    grids: [{ id: "lvl2_1", level: 2 }, { id: "lvl2_2", level: 2 }, { id: "lvl3_1", level: 3 }],
    images: ["assets/img/ocr/lvl2_1-solved.webp"],
    links: [{ label: "GitHub", url: "https://github.com/MBaptisteM/OCR_project_spe" }],
    page: null
  },
  {
    id: "vindicta",
    thumb: "assets/img/vindicta-3.webp",
    scene: "forest",
    theme: { bg: "#2f5d34", fg: "#fff6dc", accent: "#f0b04a" },
    title: "Vindicta",
    kind: { fr: "Jeu PC · Rogue-lite 3D low poly", en: "PC game · Low-poly 3D rogue-lite" },
    tagline: { fr: "Mon projet de première année, réalisé en groupe de 5.", en: "My first-year project, built by a team of five." },
    description: { fr: "Un jeu 3D low poly sur PC, fait à cinq, avec un mode multijoueur local et en ligne. On y affronte plusieurs types de monstres (gobelins, arbres hantés, ours…) et l'on peut partir à l'aventure jusqu'au sommet de la tour pour combattre le boss final et libérer sa famille.", en: "A low-poly 3D PC game made by five of us, with local and online multiplayer. You fight several kinds of monsters (goblins, haunted trees, bears…) and can set out on an adventure to the top of the tower to beat the final boss and free your family." },
    tags: [],
    cast: { fairy: "assets/img/vindicta-fairy.png" },
    images: ["assets/img/vindicta-1.webp", "assets/img/vindicta-2.webp", "assets/img/vindicta-3.webp"],
    links: [{ label: "GitHub", url: "https://github.com/MBaptisteM/Vindicta" }],
    page: null
  },
  {
    id: "pyxel-games",
    thumb: "assets/img/ndc-1.png",
    scene: "arcade",
    theme: { bg: "#1d2b53", fg: "#fff1e8", accent: "#ff77a8" },
    title: { fr: "Nuit du Code", en: "Night of Code" },
    short: { fr: "Nuit du Code", en: "Night of Code" },
    kind: { fr: "Concours de jeu vidéo · Python", en: "Game-making contest · Python" },
    tagline: { fr: "Un concours de création de jeu, et une victoire.", en: "A game-making contest, and a win." },
    description: { fr: "La Nuit du Code est un concours où l'on crée un jeu en Python avec Pyxel, en groupe de 3. Pour m'entraîner, j'ai codé un jeu à génération procédurale. Nous avons ensuite gagné le concours avec le plateformer jouable ici.", en: "The Night of Code is a contest where teams of three build a game in Python with Pyxel. To train for it, I coded a game with procedural generation. We then won the contest with the platformer you can play here." },
    howto: [
      { fr: "Pièce : +1 point", en: "Coin: +1 point" },
      { fr: "Coffre : +10 points et une vie", en: "Chest: +10 points and a life" },
      { fr: "Clé rouge : ouvre le mur de briques", en: "Red key: opens the brick wall" },
      { fr: "Champignon : -1 vie", en: "Mushroom: -1 life" },
      { fr: "Piques argentés : game over", en: "Silver spikes: game over" }
    ],
    // Le vrai jeu, intégré dans la borne et jouable directement (JavaScript pur, voir games/README.md)
    play: {
      url: "games/nuit-du-code/index.html",
      name: "NUIT DU CODE",
      label: { fr: "Jouer à la Nuit du Code", en: "Play Night of Code" },
      controls: { fr: "Q / D ou ← → : bouger · Espace ou ↑ : sauter", en: "Q / D or ← → : move · Space or ↑ : jump" },
      touch: { fr: "Flèches ◀ ▶ : bouger · ▲ : sauter", en: "Arrows ◀ ▶: move · ▲: jump" }
    },
    finale: { fr: "Vainqueur de la Nuit du Code", en: "Nuit du Code winner" },
    trophy: { fr: "Parmi plus de 6 000 participants", en: "Out of more than 6,000 participants" },
    site: { label: { fr: "Site officiel de la Nuit du Code", en: "Official Nuit du Code website" }, url: "https://www.nuitducode.net/" },
    tags: [],
    images: ["assets/img/ndc-1.png", "assets/img/ndc-4.png", "assets/img/proc-1.png", "assets/img/proc-2.png"],
    captions: [
      { fr: "Nuit du Code", en: "Night of Code" },
      { fr: "Nuit du Code", en: "Night of Code" },
      { fr: "Jeu procédural", en: "Procedural game" },
      { fr: "Jeu procédural", en: "Procedural game" }
    ],
    links: [
      { label: { fr: "Nuit du Code", en: "Night of Code" }, url: "https://github.com/MBaptisteM/NDC-Python-Game-2" },
      { label: { fr: "Jeu d'entraînement", en: "Practice game" }, url: "https://github.com/MBaptisteM/Python-Game-1" }
    ],
    page: null
  }
];
