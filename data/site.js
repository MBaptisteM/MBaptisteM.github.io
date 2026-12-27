// Year at EPITA: 3rd in 2026-2027, moves up on 1 July; past the 5th year the course is finished
window.EPITA = (() => {
  const now = new Date(), year = now.getFullYear() - 2024 + (now.getMonth() >= 6 ? 1 : 0);
  return { year, done: year > 5, fr: `${year}ᵉ année`, en: `${year}${year === 3 ? "rd" : "th"} year` };
})();

window.DATA = window.DATA || {};

// Edit your identity and links here
DATA.profile = {
  name: "Baptiste MAHE",
  firstName: "Baptiste",
  lastName: "MAHE",
  photo: "assets/img/me.webp",
  tagline: {
    fr: "Étudiant à l'EPITA et professeur de programmation. Je construis des jeux, des outils et des projets d'IA.",
    en: "EPITA student and programming teacher. I build games, tools and AI projects."
  },
  // Hero headline: one line per word, tinted with the accent of a world
  headline: [
    { text: { fr: "Des jeux.", en: "Games." }, color: "#ffcf3f" },
    { text: { fr: "Des outils.", en: "Tools." }, color: "#5cb8ff" },
    { text: { fr: "De l'IA.", en: "AI." }, color: "#6ea8ff" }
  ],
  role: { fr: "Étudiant à l'EPITA · Développeur", en: "EPITA student · Developer" },
  facts: [
    { fr: `${EPITA.done ? "Ingénieur" : EPITA.fr} · Promo 2029`, en: `${EPITA.done ? "Engineer" : EPITA.en} · Class of 2029` },
    { fr: "Professeur de programmation", en: "Programming teacher" },
    { fr: "Stage IA · Vinci Energies", en: "AI internship · Vinci Energies" }
  ],
  // Footer + hero icons: any key with a known icon in app.js shows up (linkedin, github, email, instagram, x, youtube, itch, discord)
  links: {
    linkedin: "https://www.linkedin.com/in/baptiste-mah%C3%A9-84199a2a6/",
    github: "https://github.com/MBaptisteM",
    email: "mahebaptiste.99@gmail.com"
  }
};

// Interface texts, one block per language
DATA.ui = {
  fr: {
    docTitle: "Portfolio",
    navProjects: "Projets",
    navJourney: "Expérience",
    index: "Index",
    home: "Accueil",
    prev: "Précédent",
    next: "Suivant",
    langLabel: "Changer de langue",
    eyebrow: "Portfolio",
    hello: "Salut, moi c'est",
    intro: EPITA.done
      ? "Je suis ingénieur, diplômé de l'EPITA, où j'ai aussi donné des cours de programmation. Vous trouverez ici les jeux, les outils et les projets d'IA que j'ai construits."
      : `Je suis étudiant à l'EPITA, en ${EPITA.fr}, et je donne aussi des cours de programmation. Vous trouverez ici les jeux, les outils et les projets d'IA que j'ai construits.`,
    choose: "Mes projets",
    mailMe: "M'écrire",
    contactLead: "Une question, un projet, une opportunité ? Écrivez-moi.",
    scroll: "Fais défiler",
    openProject: "Voir le projet",
    openCode: "Voir le code",
    hero: "Héros",
    kdScreens: "Le royaume en images",
    kdSeal: "Brise le sceau pour ouvrir le dépôt",
    restart: "Relancer",
    fullscreen: "Plein écran",
    howto: "Comment jouer",
    journeyTitle: "Expérience",
    journeyLead: "Mes études, un stage, et un semestre de recherche au Japon.",
    journeyHint: "Fais défiler pour voyager",
    skills: "Services à bord",
    line: "Ligne",
    contact: "Me contacter",
    elsewhere: "Me retrouver",
    explore: "Explorer",
    status: "Ouvert aux opportunités",
    backTop: "Haut de page"
  },
  en: {
    docTitle: "Portfolio",
    navProjects: "Projects",
    navJourney: "Experience",
    index: "Index",
    home: "Home",
    prev: "Previous",
    next: "Next",
    langLabel: "Switch language",
    eyebrow: "Portfolio",
    hello: "Hi, I'm",
    intro: EPITA.done
      ? "I'm an engineer, an EPITA graduate, and I also taught programming there. Here are the games, tools and AI projects I've built."
      : `I'm a ${EPITA.year === 3 ? "third" : EPITA.year === 4 ? "fourth" : "fifth"}-year student at EPITA, and I also teach programming. Here are the games, tools and AI projects I've built.`,
    choose: "My projects",
    mailMe: "Email me",
    contactLead: "A question, a project, an opportunity? Write to me.",
    scroll: "Scroll",
    openProject: "View the project",
    openCode: "View the code",
    hero: "Hero",
    kdScreens: "The realm in pictures",
    kdSeal: "Break the seal to open the repository",
    restart: "Restart",
    fullscreen: "Fullscreen",
    howto: "How to play",
    journeyTitle: "Experience",
    journeyLead: "My studies, an internship, and a research semester in Japan.",
    journeyHint: "Scroll to travel",
    skills: "Services on board",
    line: "Line",
    contact: "Get in touch",
    elsewhere: "Find me",
    explore: "Explore",
    status: "Open to opportunities",
    backTop: "Back to top"
  }
};
