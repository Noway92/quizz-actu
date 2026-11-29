import { ACCESSOIRES_PAR_CATEGORIE, ACCROCHES, EVENEMENTS, MAX_ACCESSOIRES, type Accessoire, type Evenement } from "../config/tenues";

const dansLaPeriode = (date: string, { debut, fin }: Evenement) => {
  if (debut.length === 10) return date >= debut && date <= fin;
  const jour = date.slice(5);
  return debut <= fin ? jour >= debut && jour <= fin : jour >= debut || jour <= fin;
};

export const evenementDuJour = (date: string) => EVENEMENTS.find((e) => dansLaPeriode(date, e));

const estAccessoireValide = (valeur: string): valeur is Accessoire => Object.prototype.hasOwnProperty.call(ACCROCHES, valeur);

// Priorité : événement du calendrier, puis accessoires choisis pour la question (ou catégorie en repli) ; jamais deux pièces au même point d'accroche.
export const choisirTenue = (date: string | undefined, categorie?: string, accessoiresQuestion?: readonly string[]): Accessoire[] => {
  const deLaQuestion = (accessoiresQuestion ?? []).filter(estAccessoireValide);
  const deLaCategorie = (categorie && ACCESSOIRES_PAR_CATEGORIE[categorie as keyof typeof ACCESSOIRES_PAR_CATEGORIE]) || [];
  const candidats = [
    ...(date ? evenementDuJour(date)?.accessoires ?? [] : []),
    ...(deLaQuestion.length ? deLaQuestion : deLaCategorie),
  ];
  const tenue: Accessoire[] = [];
  for (const a of candidats) {
    if (tenue.length >= MAX_ACCESSOIRES) break;
    if (!tenue.some((t) => ACCROCHES[t] === ACCROCHES[a])) tenue.push(a);
  }
  return tenue;
};

export const CHAPEAU_DE_BASE: Accessoire = "casquette";
export const MAX_RELAIS = 2;
export const PREMIERE_QUESTION_RELAIS = 2;
export const ECART_MIN_RELAIS = 3;

export type DirectionRelais = "gauche" | "droite" | "haut" | "bas";
const DIRECTIONS_RELAIS: DirectionRelais[] = ["gauche", "haut", "droite", "bas"];
const REPLIQUES_RELAIS = ["Pousse-toi !", "À moi le micro !", "Place au suivant !", "Je prends la relève !"];

export const estChapeau = (a: Accessoire) => ACCROCHES[a] === "tete";

export interface QuestionPourTenue {
  categorie: string;
  accessoires?: readonly string[];
}

export interface Relais {
  direction: DirectionRelais;
  replique: string;
}

export interface PlanTenues {
  base: Accessoire[];
  chapeaux: Accessoire[];
  objets: (Accessoire | null)[];
  relais: (Relais | null)[];
}

// Chapeaux saisonniers : réservés à leur événement du calendrier, jamais choisis librement pour une question.
const CHAPEAUX_SAISONNIERS: readonly Accessoire[] = ["bonnet-noel", "chapeau-sorciere"];

// Accessoires proposés pour une question : la liste de l'IA (vide = aucun), ou la catégorie pour les anciens quiz sans liste.
const accessoiresSouhaites = (q: QuestionPourTenue): Accessoire[] =>
  (q.accessoires === undefined
    ? ACCESSOIRES_PAR_CATEGORIE[q.categorie as keyof typeof ACCESSOIRES_PAR_CATEGORIE] ?? []
    : q.accessoires.filter(estAccessoireValide)
  ).filter((a) => !CHAPEAUX_SAISONNIERS.includes(a));

// Chapeau de base : celui de la catégorie la plus présente dans la vidéo (à égalité, la première apparue), en sautant les catégories sans chapeau.
export function chapeauDominant(questions: readonly QuestionPourTenue[]): Accessoire {
  const compte = new Map<string, { nb: number; premiere: number }>();
  questions.forEach((q, i) => {
    const c = compte.get(q.categorie) ?? { nb: 0, premiere: i };
    c.nb++;
    compte.set(q.categorie, c);
  });
  const categories = [...compte.entries()].sort((a, b) => b[1].nb - a[1].nb || a[1].premiere - b[1].premiere);
  for (const [categorie] of categories) {
    const chapeau = (ACCESSOIRES_PAR_CATEGORIE[categorie as keyof typeof ACCESSOIRES_PAR_CATEGORIE] ?? []).find(estChapeau);
    if (chapeau) return chapeau;
  }
  return CHAPEAU_DE_BASE;
}

// Le chapeau reste le même pendant toute la vidéo : il ne change que lorsqu'un nouveau pigeon en pousse un autre (au plus MAX_RELAIS fois).
// Les objets (en main, au cou, au sol) suivent la question et sont facultatifs.
export function planifierTenues(date: string | undefined, questions: readonly QuestionPourTenue[]): PlanTenues {
  const evenement = date ? evenementDuJour(date)?.accessoires ?? [] : [];
  const chapeauEvenement = evenement.find(estChapeau);
  const fixes = evenement.filter((a) => !estChapeau(a)).slice(0, MAX_ACCESSOIRES - 1);
  let courant = chapeauEvenement ?? chapeauDominant(questions);
  const base = [courant, ...fixes];
  const prises = new Set(base.map((a) => ACCROCHES[a]));
  const places = MAX_ACCESSOIRES - base.length;

  const chapeaux: Accessoire[] = [];
  const objets: (Accessoire | null)[] = [];
  const relais: (Relais | null)[] = [];
  let dernierRelais = -ECART_MIN_RELAIS;

  questions.forEach((q, i) => {
    let r: Relais | null = null;
    const nouveau = accessoiresSouhaites(q).find(estChapeau);
    const changeDeCategorie = i > 0 && q.categorie !== questions[i - 1].categorie;
    const nbRelais = relais.filter(Boolean).length;
    if (!chapeauEvenement && nouveau && nouveau !== courant && changeDeCategorie && nbRelais < MAX_RELAIS && i >= PREMIERE_QUESTION_RELAIS && i - dernierRelais >= ECART_MIN_RELAIS) {
      courant = nouveau;
      dernierRelais = i;
      r = {
        direction: DIRECTIONS_RELAIS[(i + nbRelais * 2) % DIRECTIONS_RELAIS.length],
        replique: REPLIQUES_RELAIS[(i + nbRelais) % REPLIQUES_RELAIS.length],
      };
    }
    chapeaux.push(courant);
    relais.push(r);
    objets.push(places > 0 ? accessoiresSouhaites(q).find((a) => !estChapeau(a) && !prises.has(ACCROCHES[a])) ?? null : null);
  });

  return { base, chapeaux, objets, relais };
}

export const tenueDeLaQuestion = (plan: PlanTenues, index: number): Accessoire[] => {
  if (index < 0 || index >= plan.chapeaux.length) return plan.base;
  const fixes = plan.base.slice(1);
  const objet = plan.objets[index];
  return [plan.chapeaux[index], ...fixes, ...(objet ? [objet] : [])];
};
