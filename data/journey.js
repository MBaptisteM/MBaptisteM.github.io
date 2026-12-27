// Each stop is a place on the trip, in the order you travel through them. Reorder or add stops freely.
// geo: [longitude, latitude] on the map, short: label on the pin, lab: label side (l, r, t, b)
DATA.journey = [
  {
    id: "epita", mark: "assets/img/logos/epita-logo.png", spot: [0, 40], short: "EPITA", geo: [2.36, 48.82], lab: "b",
    color: "#0a5cff",
    kind: { fr: "École d'ingénieurs · Enseignement", en: "Engineering school · Teaching" },
    title: "EPITA",
    places: [{ fr: "France", en: "France" }],
    description: {
      fr: (EPITA.done ? "J'ai terminé le cursus et je suis ingénieur." : `Je suis en ${EPITA.fr}.`) + " J'y ai notamment réalisé un projet d'OCR et un jeu vidéo, et recodé un interpréteur de commandes, malloc et make. " + (EPITA.done ? "J'y ai aussi enseigné la programmation et l'IA. Mon diplôme d'ingénieur est reconnu par la CTI." : "J'y travaille aussi comme professeur de programmation et d'IA. À la fin du cursus, j'aurai un diplôme d'ingénieur reconnu par la CTI."),
      en: (EPITA.done ? "I've finished the course and I'm an engineer." : `I'm in my ${EPITA.en}.`) + " Projects there have included an OCR system, a video game, and rewriting a shell, malloc and make. " + (EPITA.done ? "I also taught programming and AI there. My engineering degree is accredited by the CTI." : "I also work there as a programming and AI teacher. I'll graduate with an engineering degree accredited by the CTI.")
    },
    skills: [],
    building: "assets/img/epita-building.webp",
    logo: ["assets/img/logos/epita.png", "https://fr.wikipedia.org/wiki/Special:FilePath/Epita.png"],
    collage: [
      { src: "assets/img/epita/amphi.webp", cap: { fr: "En amphi", en: "Lecture hall" }, ratio: "3 / 4" },
      { src: "assets/img/epita/salle.webp", cap: { fr: "Salle de travail", en: "Computer room" }, ratio: "3 / 4" },
      { note: { fr: "Élève… et prof de prog !", en: "Student… and coding teacher!" }, x: 50, y: 77, w: 48, r: 6 },
      { tape: { fr: "int main()", en: "int main()" }, x: 3, y: 88, w: 38, r: -9 }
    ],
    image: "assets/img/epita.svg"
  },
  {
    id: "vinci", mark: "assets/img/logos/vinci-logo.png", spot: [48, 30], short: "Vinci", geo: [16.37, 48.21], lab: "t",
    color: "#e8003f",
    kind: { fr: "Stage · Pôle IA", en: "Internship · AI team" },
    title: "Vinci Energies",
    places: [{ fr: "Paris", en: "Paris" }, { fr: "Vienne", en: "Vienna" }, { fr: "Nantes", en: "Nantes" }],
    description: { fr: "Deux mois dans le pôle IA, à Paris : j'ai développé un agent améliorateur de prompts et travaillé sur une IA de classification automatique de tickets. Je suis aussi allé à la rencontre de mon équipe à Vienne et à Nantes. J'y ai travaillé en anglais avec des Allemands et des Autrichiens.", en: "Two months in the AI team in Paris: I built a prompt-improving agent and worked on an AI that classifies tickets automatically. I also went to meet my team in Vienna and Nantes. I worked in English with German and Austrian colleagues." },
    skills: [],
    building: "assets/img/vinci-building.webp",
    logo: ["assets/img/logos/vinci.png", "https://www.vinci-energies.com/app/themes/vinci-energies-corporate/dist/images/logo.svg"],
    collage: [
      { src: "assets/img/vinci/equipe-nantes.webp", cap: { fr: "Mon équipe à Nantes", en: "My team in Nantes" }, ratio: "4 / 3" },
      { logo: "assets/img/logos/vinci.png", x: 38, y: 72, w: 58, r: 5 },
      { note: { fr: "Paris · Vienne · Nantes", en: "Paris · Vienna · Nantes" }, x: 58, y: 14, w: 40, r: 8 },
      { tape: { fr: "mon agent IA", en: "my AI agent" }, x: 2, y: 90, w: 38, r: -6 }
    ],
    image: "assets/img/vinci.svg"
  },
  {
    id: "shibaura", mark: "assets/img/logos/shibaura-logo.png", spot: [108, 36], short: "Shibaura", geo: [139.65, 35.68], lab: "b",
    color: "#00a86b",
    kind: { fr: "Semestre à l'étranger · Recherche", en: "Semester abroad · Research" },
    title: "Shibaura Institute of Technology",
    places: [{ fr: "Japon", en: "Japan" }],
    description: {
      fr: "Un semestre de cours classiques et de la recherche en intelligence artificielle, au laboratoire du professeur Tipporn Laohakangvalvit : générer des images de plantes et d'objets « kawaii » réalistes avec un LLM, du RAG et de l'IA générative, dans le cadre d'une recherche sur l'amélioration de la qualité des open spaces. J'y ai aussi beaucoup pratiqué mon anglais.",
      en: "A regular semester of classes plus artificial intelligence research in Professor Tipporn Laohakangvalvit's laboratory: generating realistic “kawaii” plants and objects with an LLM, RAG and generative AI, as part of research on improving the quality of open-plan offices. I also practised my English a lot."
    },
    skills: [],
    building: "assets/img/shibaura-building.webp",
    document: {
      url: "assets/docs/rapport-recherche-shibaura-baptiste-mahe.pdf",
      label: { fr: "Télécharger mon rapport de recherche", en: "Download my research report" },
      meta: { fr: "PDF · 10 pages · 1,3 Mo · en anglais", en: "PDF · 10 pages · 1.3 MB" }
    },
    whiteLogo: true,
    logo: ["assets/img/logos/shibaura.png", "https://commons.wikimedia.org/wiki/Special:FilePath/Shibaura_Institute_of_Technology_logo.svg?width=1000"],
    collage: [
      { src: "assets/img/shibaura/research.webp", cap: { fr: "Diplôme de recherche", en: "Research certificate" }, x: 1, y: 18, w: 46, r: -8, ar: "3 / 4" },
      { src: "assets/img/shibaura/sandwich.webp", cap: { fr: "Diplôme du semestre", en: "Semester certificate" }, x: 43, y: 55, w: 57, r: 4, ar: "4 / 3" },
      { note: { fr: "芝浦 ✿ Japon", en: "芝浦 ✿ Japan" }, x: 2, y: 86, w: 34, r: -5 }
    ],
    image: "assets/img/shibaura.svg"
  },
  {
    id: "cabrini", mark: "assets/img/logos/cabrini-logo.png", spot: [52, -8], short: "Cabrini", geo: [3.1, 49.3], lab: "t",
    color: "#8a3ffc",
    kind: { fr: "Lycée · Baccalauréat", en: "High school · Baccalauréat" },
    title: "Lycée Françoise Cabrini",
    places: [{ fr: "France", en: "France" }],
    description: { fr: "Mon lycée. J'y ai obtenu mon bac avec la mention très bien, avec les maths et la NSI (informatique) en spécialités. J'y ai aussi participé à un concours d'éloquence et suivi un stage de rhétorique.", en: "My high school. I got my baccalauréat there with a “très bien” distinction, majoring in maths and computer science (NSI). I also entered a public speaking contest and attended a rhetoric workshop." },
    skills: [],
    building: "assets/img/cabrini-building.webp",
    logo: ["assets/img/logos/cabrini.png", "https://www.cabrini.fr/wp-content/uploads/2019/04/cropped-logo_cabrini_couleur.png"],
    subjects: [
      { fr: "Maths", en: "Maths" },
      { fr: "NSI (informatique)", en: "NSI (computer science)" },
      { fr: "Physique", en: "Physics", dropped: true }
    ],
    collage: [
      { src: "assets/img/collage/eloquence.webp", cap: { fr: "Concours d'éloquence", en: "Public speaking contest" }, x: 14, y: 51, w: 84, r: 4, ar: "16 / 9" }
    ],
    image: "assets/img/cabrini.svg"
  }
];
