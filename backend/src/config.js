export const PORT = process.env.PORT || 3000;

export const FEEDS = [
  {
    name: "Le Monde",
    url: "https://www.lemonde.fr/rss/une.xml",
    lang: "fr",
  },
  {
    name: "BFM TV",
    url: "https://www.bfmtv.com/rss/news-24-7/",
    lang: "fr",
  },
  {
    name: "France 24",
    url: "https://www.france24.com/fr/rss",
    lang: "fr",
  },
  {
    name: "France Info",
    url: "https://www.francetvinfo.fr/titres.rss",
    lang: "fr",
  },
  {
    name: "20 Minutes",
    url: "https://www.20minutes.fr/feeds/rss-une.xml",
    lang: "fr",
  },
  {
    name: "Ouest-France",
    url: "https://www.ouest-france.fr/rss-en-continu.xml",
    lang: "fr",
  },
  {
    name: "BBC World",
    url: "https://feeds.bbci.co.uk/news/world/rss.xml",
    lang: "en",
  },
  {
    name: "The Guardian",
    url: "https://www.theguardian.com/international/rss",
    lang: "en",
  },
];

export const POLL_INTERVAL_MS = Number(process.env.POLL_INTERVAL_MS || 5 * 60 * 1000);

export const RETENTION_HOURS = Number(process.env.RETENTION_HOURS || 72);

export const DEATH_KEYWORDS = {
  fr: [
    "est mort",
    "est morte",
    "est décédé",
    "est décédée",
    "décès de",
    "décès d'",
    "mort de",
    "mort d'",
    "meurt",
    "vient de mourir",
    "s'est éteint",
    "s'est éteinte",
    "nécrologie",
  ],
  en: [
    "dies at",
    "died at",
    "has died",
    "death of",
    "obituary",
    "passes away",
    "passed away",
  ],
};

export const PERSON_HINTS = {
  fr: [
    "acteur", "actrice", "chanteur", "chanteuse", "musicien", "musicienne",
    "écrivain", "romancier", "romancière", "réalisateur", "réalisatrice",
    "politique", "ministre", "député", "sénateur", "maire", "président",
    "premier ministre", "scientifique", "chercheur", "chercheuse",
    "historien", "historienne", "journaliste", "animateur", "animatrice",
    "sportif", "sportive", "footballeur", "tennisman", "artiste",
    "comédien", "comédienne", "humoriste", "dessinateur", "philosophe",
    "prix nobel", "académicien", "peintre", "photographe", "architecte",
  ],
  en: [
    "actor", "actress", "singer", "musician", "writer", "author",
    "director", "politician", "minister", "president", "scientist",
    "journalist", "athlete", "footballer", "player", "artist",
    "comedian", "novelist", "historian", "nobel", "painter",
    "photographer", "architect", "philosopher", "legend", "star",
  ],
};

export const STRONG_OBIT_KEYWORDS = [
  "nécrologie",
  "obituary",
  "mort de",
  "mort d'",
  "décès de",
  "décès d'",
  "death of",
  "has died",
  "est décédé",
  "est mort",
];

// v9 : affaires de justice (procès, condamnations, verdict, homicide…) —
// rejet DUR : même un article très « riche » en mots de décès ne doit jamais
// passer (ex. procès des médecins de Maradona, mort en 2020).
export const JUSTICE_PATTERNS = [
  /condamnat/i,
  /\bprocès\b/i,
  /\bverdict\b/i,
  /\bhomicide\b/i,
  /\bprison\b/i,
  /\bmeurtrières?\b/i,
  /\bcour d'assises\b/i,
  /\binculpat/i,
];

export const NEGATIVE_PATTERNS = [
  /procès/i,
  // v9 : affaires de justice autour d'un décès ancien (ex. procès des
  // médecins de Maradona, mort en 2020) — pas une annonce de décès.
  /condamnat/i,
  /\bhomicide\b/i,
  /\bprison\b/i,
  /\bverdict\b/i,
  /\bmeurtrières?\b/i,
  /enquête sur la mort/i,
  /meurtre/i,
  /assassin/i,
  /accident.{0,40}(mort|décès)/i,
  /guerre/i,
  /attentat/i,
  /bilan/i,
  /tué/i,
  /victime/i,
  /drame/i,
  /suicide/i,
  /condamné/i,
  /condamn(é|ée|és|ées)?\b.*\b(jug|peine|prison|assises)/i,
  /\bjug\w*\b.*\b(ann|mois|ans|proc|tribunal|assises|peine)/i,
  /alcool/i,
  /permis de conduire/i,
  /marche blanche/i,
  /conjoint/i,
  /pédophil/i,
  /\bviol\b/i,
  /agress/i,
  /enlev(é|ée|ement)/i,
  /disparition inquiétante/i,
  /\baffaire\b/i,
  /\bcadavre\b/i,
  /\bmeurtre\b/i,
  /percut(e|ée)?\b/i,
  /renvers(e|ée)\b/i,
  /\bpi(é|e)ton\b/i,
  /\bcamion\b/i,
  /\bvoiture\b/i,
  /\bmoto\b/i,
  /\bcycliste\b/i,
];

// Animaux et non-humains : leur « mort » ne doit jamais déclencher une alerte
export const NON_HUMAN_WORDS = [
  "loutre", "chien", "chienne", "chat", "chaton", "panda", "gorille",
  "éléphant", "lion", "lionne", "tigre", "dauphin", "baleine", "orque",
  "tortue", "perroquet", "cheval", "jument", "vache", "cochon",
  "girafe", "zèbre", "ours", "loup", "renard", "singe", "koala",
  "kangourou", "pingouin", "manchot", "flamant", "autruche", "aigle",
  "faucon", "hibou", "chouette", "corbeau", "serpent", "crocodile",
  "alligator", "hippopotame", "rhinocéros", "antilope", "gazelle",
  "chèvre", "mouton", "âne", "canard", "oie", "cygne", "paon",
  "poisson", "requin", "morue", "thon", "crevette", "homard",
  "abeille", "frelon", "araignée", "scorpion", "hamster", "lapin",
  "furet", "cochon d'inde", "poney", "ânier",
];
