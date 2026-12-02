import { reglages } from "../../config/reglages.js";
import { estChronique, jetonsDe, sontProches } from "./doublons.js";
import { estPolitique, estSensible } from "./filtres.js";

export interface ArticleSujet {
  source: string;
  titre: string;
  chapo: string;
  url: string;
  collecteLe: string;
}

export interface Candidat {
  id: number;
  cle: string;
  titre: string;
  categorie: string;
  nombreSources: number;
  derniereUtilisation: string | null;
  articles: ArticleSujet[];
}

export type Panier = "france" | "monde" | "insolite";

export const panierDe = (categorie: string): Panier =>
  categorie === "monde" ? "monde" : categorie === "insolite" ? "insolite" : "france";

const meilleurChapo = (c: Candidat) => Math.max(0, ...c.articles.map((a) => a.chapo.length));

export function estEligible(c: Candidat, maintenant = Date.now()): boolean {
  const { joursSansRepetition, fraicheurSujetsHeures, minCaracteresChapo } = reglages.quiz;
  if (c.derniereUtilisation) {
    const jours = (maintenant - new Date(c.derniereUtilisation).getTime()) / 86400_000;
    if (jours < joursSansRepetition) return false;
  }
  const recent = c.articles.some((a) => maintenant - new Date(a.collecteLe).getTime() <= fraicheurSujetsHeures * 3600_000);
  if (!recent) return false;
  if (meilleurChapo(c) < minCaracteresChapo) return false;
  if (c.categorie === "politique") return false;
  if (estChronique(c.titre) || (c.articles.length > 0 && c.articles.every((a) => estChronique(a.titre)))) return false;
  const texte = [c.titre, ...c.articles.flatMap((a) => [a.titre, a.chapo])].join(" ");
  return !estSensible(texte) && !estPolitique(texte);
}

const parImportance = (a: Candidat, b: Candidat) =>
  b.nombreSources - a.nombreSources || meilleurChapo(b) - meilleurChapo(a) || a.id - b.id;

export interface ResultatSelection {
  retenus: Candidat[];
  reserve: Candidat[];
}

// `dejaPoses` : textes (question + titre du sujet) des quiz des derniers jours ; un sujet qui leur ressemble est écarté,
// de même qu'un sujet qui ressemble à un sujet déjà retenu (la même actu coupée en plusieurs sujets).
export function choisirSujets(candidats: Candidat[], maintenant = Date.now(), dejaPoses: string[] = []): ResultatSelection {
  const { maxParCategorie, sujetsDeReserve } = reglages.quiz;
  const total = reglages.nombreQuestions;
  const poses = dejaPoses.map(jetonsDe);
  const jetons = new Map(candidats.map((c) => [c.id, jetonsDe(c.titre)]));
  const tries = candidats
    .filter((c) => estEligible(c, maintenant) && !poses.some((p) => sontProches(jetons.get(c.id)!, p)))
    .sort(parImportance);

  const retenus: Candidat[] = [];
  const parCategorie = new Map<string, number>();
  const prendre = (c: Candidat) => {
    retenus.push(c);
    parCategorie.set(c.categorie, (parCategorie.get(c.categorie) ?? 0) + 1);
  };
  const autorise = (c: Candidat) => panierDe(c.categorie) !== "france" || (parCategorie.get(c.categorie) ?? 0) < maxParCategorie;
  const distinct = (c: Candidat) => !retenus.some((r) => sontProches(jetons.get(c.id)!, jetons.get(r.id)!));

  for (const panier of ["france", "monde", "insolite"] as const) {
    const quota = reglages.quotasCategories[panier];
    let n = 0;
    for (const c of tries) {
      if (n >= quota) break;
      if (panierDe(c.categorie) !== panier || retenus.includes(c) || !autorise(c) || !distinct(c)) continue;
      prendre(c);
      n++;
    }
  }
  for (const c of tries) {
    if (retenus.length >= total) break;
    if (!retenus.includes(c) && autorise(c) && distinct(c)) prendre(c);
  }
  for (const c of tries) {
    if (retenus.length >= total) break;
    if (!retenus.includes(c) && distinct(c)) prendre(c);
  }
  for (const c of tries) {
    if (retenus.length >= total) break;
    if (!retenus.includes(c)) prendre(c);
  }

  const reserve = tries.filter((c) => !retenus.includes(c) && distinct(c)).slice(0, sujetsDeReserve);
  return { retenus, reserve };
}

// Les sujets les plus couverts (donc les plus connus) reçoivent les questions faciles, les moins couverts les difficiles.
export function cibleDifficulte(retenus: Candidat[]): Map<number, 1 | 2 | 3> {
  const [faciles, moyennes] = reglages.quiz.repartitionDifficulte;
  const cibles = new Map<number, 1 | 2 | 3>();
  [...retenus].sort(parImportance).forEach((c, i) => cibles.set(c.id, i < faciles ? 1 : i < faciles + moyennes ? 2 : 3));
  return cibles;
}

export const TYPES_QUESTION = ["combien", "qui", "où", "quoi", "quand", "lequel"] as const;
export const typeQuestion = (index: number) => TYPES_QUESTION[index % TYPES_QUESTION.length];
