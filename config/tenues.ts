import type { Categorie } from "./sources";

export type Accroche = "tete" | "cou" | "torse" | "mainGauche" | "mainDroite" | "dos" | "sol";

export const LISTE_ACCESSOIRES = [
  "bonnet-noel", "chapeau-sorciere", "chapeau-fete", "cocarde", "coeur", "crayon", "medaille",
  "bandeau", "sifflet", "globe", "casque-audio", "beret", "chapeau-detective", "loupe", "noeud-papillon",
  "casquette", "parapluie", "casque-astronaute",
] as const;

export type Accessoire = (typeof LISTE_ACCESSOIRES)[number];

// Une seule pièce par point d'accroche : deux chapeaux ne se cumulent pas.
export const ACCROCHES: Record<Accessoire, Accroche> = {
  "bonnet-noel": "tete",
  "chapeau-sorciere": "tete",
  "chapeau-fete": "tete",
  cocarde: "torse",
  coeur: "mainDroite",
  crayon: "mainDroite",
  medaille: "cou",
  bandeau: "tete",
  sifflet: "cou",
  globe: "sol",
  "casque-audio": "tete",
  beret: "tete",
  "chapeau-detective": "tete",
  loupe: "mainDroite",
  "noeud-papillon": "cou",
  casquette: "tete",
  parapluie: "mainDroite",
  "casque-astronaute": "tete",
};

export const DESCRIPTIONS_ACCESSOIRES: Record<Accessoire, string> = {
  "bonnet-noel": "Noël, fêtes de fin d'année",
  "chapeau-sorciere": "Halloween, fantastique, sorcellerie",
  "chapeau-fete": "fête, anniversaire, célébration",
  cocarde: "patrimoine ou symbole national français (hors politique)",
  coeur: "amour, solidarité, santé",
  crayon: "école, éducation, presse, écriture, littérature",
  medaille: "victoire, record, Jeux olympiques, compétition",
  bandeau: "sport, course, athlétisme, tennis",
  sifflet: "arbitrage, football, sport collectif",
  globe: "international, géographie, voyage, climat mondial",
  "casque-audio": "musique, podcast, tech, jeu vidéo, streaming",
  beret: "culture, art, cinéma, gastronomie, France",
  "chapeau-detective": "enquête, mystère, énigme, fait insolite",
  loupe: "science, découverte, recherche, observation, insolite",
  "noeud-papillon": "économie, entreprise, cérémonie, gala",
  casquette: "reportage, presse, actualité, terrain",
  parapluie: "météo, pluie, tempête, climat",
  "casque-astronaute": "espace, astronomie, fusée, satellite, planète",
};

export const MAX_ACCESSOIRES = 2;

// Le premier accessoire est prioritaire si la place est limitée.
export const ACCESSOIRES_PAR_CATEGORIE: Record<Categorie, Accessoire[]> = {
  france: [],
  monde: ["globe"],
  sport: ["sifflet", "bandeau"],
  tech: ["casque-audio"],
  culture: ["beret"],
  insolite: ["chapeau-detective", "loupe"],
  economie: ["noeud-papillon"],
};

// Dates « MM-JJ » (chaque année) ou « AAAA-MM-JJ » (une seule fois). Une période peut passer le 31 décembre.
export type Evenement = { nom: string; debut: string; fin: string; accessoires: Accessoire[] };

export const EVENEMENTS: Evenement[] = [
  { nom: "Nouvel An", debut: "12-31", fin: "01-02", accessoires: ["chapeau-fete"] },
  { nom: "Saint-Valentin", debut: "02-14", fin: "02-14", accessoires: ["coeur"] },
  { nom: "14 juillet", debut: "07-13", fin: "07-14", accessoires: ["cocarde"] },
  { nom: "Rentrée", debut: "09-01", fin: "09-05", accessoires: ["crayon"] },
  { nom: "Halloween", debut: "10-25", fin: "10-31", accessoires: ["chapeau-sorciere"] },
  { nom: "Noël", debut: "12-01", fin: "12-26", accessoires: ["bonnet-noel"] },
  { nom: "Euro 2028", debut: "2028-06-09", fin: "2028-07-09", accessoires: ["sifflet"] },
  { nom: "JO de Los Angeles", debut: "2028-07-14", fin: "2028-07-30", accessoires: ["medaille"] },
  { nom: "JO d'hiver 2030", debut: "2030-02-01", fin: "2030-02-17", accessoires: ["medaille"] },
];
