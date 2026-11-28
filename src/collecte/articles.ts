import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { sources, type Source } from "../../config/sources.js";
import { reglages } from "../../config/reglages.js";
import { recuperer } from "../lib/http.js";
import { analyserFlux, type ArticleBrut } from "./rss.js";

export interface Article extends ArticleBrut {
  source: string;
  categorie: string;
  hashTitre: string;
}

export interface RapportSource {
  source: string;
  ok: boolean;
  articles: number;
  erreur?: string;
}

export const normaliserTitre = (titre: string) =>
  titre
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

export const hashTitre = (titre: string) => createHash("sha1").update(normaliserTitre(titre)).digest("hex");

export function normaliserUrl(url: string): string {
  const u = new URL(url);
  u.hash = "";
  for (const cle of [...u.searchParams.keys()]) if (/^(utm_|xtor|at_)/.test(cle)) u.searchParams.delete(cle);
  return u.toString();
}

// Une source sans date (ex. Le Parisien) est gardée : son flux ne liste que l'actualité du moment.
export function filtrerRecents(articles: Article[], maintenant = Date.now()): Article[] {
  const limite = maintenant - reglages.fraicheurHeures * 3600_000;
  return articles.filter((a) => !a.publieLe || a.publieLe.getTime() >= limite);
}

export function dedoublonner(articles: Article[]): Article[] {
  const urls = new Set<string>();
  const hashs = new Set<string>();
  const uniques: Article[] = [];
  for (const a of articles) {
    if (urls.has(a.url) || hashs.has(a.hashTitre)) continue;
    urls.add(a.url);
    hashs.add(a.hashTitre);
    uniques.push(a);
  }
  return uniques;
}

async function collecterSource(source: Source): Promise<Article[]> {
  const xml = await (await recuperer(source.url)).text();
  return analyserFlux(xml).map((a) => ({
    ...a,
    url: normaliserUrl(a.url),
    source: source.id,
    categorie: source.categorie,
    hashTitre: hashTitre(a.titre),
  }));
}

export async function collecterTout(): Promise<{ articles: Article[]; rapport: RapportSource[] }> {
  const brut: Article[] = [];
  const rapport: RapportSource[] = [];
  for (const source of sources) {
    try {
      const articles = await collecterSource(source);
      brut.push(...articles);
      rapport.push({ source: source.id, ok: true, articles: articles.length });
    } catch (erreur) {
      rapport.push({ source: source.id, ok: false, articles: 0, erreur: (erreur as Error).message });
    }
  }
  return { articles: dedoublonner(filtrerRecents(brut)), rapport };
}

// QUIZ_DATE est fixée une fois par `quotidien.ts` (en heure de Paris) pour que toutes les étapes écrivent dans le même dossier.
export const dateDuQuiz = (date?: Date) => (date ? date.toISOString().slice(0, 10) : process.env.QUIZ_DATE ?? new Date().toISOString().slice(0, 10));

export const dossierDuJour = (date?: Date) => join("sorties", dateDuQuiz(date));

export async function ecrireSortie(nom: string, donnees: unknown, date?: Date) {
  const dossier = dossierDuJour(date);
  await mkdir(dossier, { recursive: true });
  await writeFile(join(dossier, nom), JSON.stringify(donnees, null, 2), "utf8");
}
