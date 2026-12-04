import { z } from "zod";
import { reglages } from "../../config/reglages.js";
import { clientSupabase } from "../lib/supabase.js";
import { demanderJson } from "../lib/mistral.js";
import { categories } from "./schema.js";

interface ArticleBase {
  id: number;
  source: string;
  titre: string;
  chapo: string;
  categorie: string | null;
}

interface SujetExistant {
  id: number;
  cle: string;
  titre: string;
}

const groupesSchema = z.object({
  groupes: z.array(
    z.object({
      cle: z.string().regex(/^[a-z0-9-]{3,60}$/),
      titre: z.string().min(5).max(120),
      categorie: z.enum(categories),
      indices: z.array(z.number().int()).min(1),
      sujetExistantId: z.number().int().nullable(),
    }),
  ),
});

export interface BilanRegroupement {
  articlesTraites: number;
  sujetsCrees: number;
  articlesRattachesAExistants: number;
  sujetsMultiSources: number;
}

const MOTS_COURANTS = new Set(["france","francais","francaise","selon","apres","avant","entre","depuis","contre","alors","comme","dans","leurs","cette","ainsi","aussi","faire","fait","sera","apres","pourquoi","comment","encore","toujours","premier","premiere","nouveau","nouvelle","annee","annonce","annonceur"]);

export const motsSignificatifs = (texte: string): Set<string> =>
  new Set(
    texte
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .split(/[^a-z0-9]+/)
      .filter((m) => m.length >= 5 && !MOTS_COURANTS.has(m)),
  );

const partageUnMot = (a: Set<string>, b: Set<string>) => [...a].some((m) => b.has(m));
const texteArticle = (a: { titre: string; chapo: string }) => `${a.titre} ${a.chapo}`;

// Le modèle peut se tromper d'indice sur une longue liste : on détache les articles sans aucun mot en commun avec le reste du groupe.
export function verifierGroupe<T extends { titre: string; chapo: string }>(membres: T[]): { gardes: T[]; detaches: T[] } {
  if (membres.length < 2) return { gardes: membres, detaches: [] };
  const mots = membres.map((m) => motsSignificatifs(texteArticle(m)));
  const gardes: T[] = [];
  const detaches: T[] = [];
  membres.forEach((m, i) => {
    const lie = mots.some((autres, j) => j !== i && partageUnMot(mots[i], autres));
    (lie ? gardes : detaches).push(m);
  });
  return gardes.length >= 2 ? { gardes, detaches } : { gardes: [], detaches: membres };
}

export function titreCoherent(titreModele: string, membres: { titre: string; chapo: string }[]): string {
  const motsTitre = motsSignificatifs(titreModele);
  const ok = membres.some((m) => partageUnMot(motsTitre, motsSignificatifs(texteArticle(m))));
  return ok ? titreModele : membres[0].titre.slice(0, 120);
}

const categorieMajoritaire = (articles: ArticleBase[]) => {
  const n = new Map<string, number>();
  for (const a of articles) if (a.categorie) n.set(a.categorie, (n.get(a.categorie) ?? 0) + 1);
  return [...n.entries()].sort((x, y) => y[1] - x[1])[0]?.[0] ?? null;
};

export async function regrouperEnSujets(): Promise<BilanRegroupement> {
  const supabase = clientSupabase();
  const depuis48h = new Date(Date.now() - 48 * 3600_000).toISOString();
  const depuis7j = new Date(Date.now() - 7 * 86400_000).toISOString();

  const { data: articlesLus, error: e1 } = await supabase
    .from("articles")
    .select("id, source, titre, chapo, categorie")
    .is("sujet_id", null)
    .gte("collecte_le", depuis48h)
    .order("id");
  if (e1) throw new Error(`Lecture des articles : ${e1.message}`);
  const articles = (articlesLus ?? []) as ArticleBase[];
  if (articles.length === 0) return { articlesTraites: 0, sujetsCrees: 0, articlesRattachesAExistants: 0, sujetsMultiSources: 0 };

  const { data: sujetsLus, error: e2 } = await supabase
    .from("sujets")
    .select("id, cle, titre")
    .gte("premiere_apparition", depuis7j)
    .order("premiere_apparition", { ascending: false })
    .limit(1000);
  if (e2) throw new Error(`Lecture des sujets : ${e2.message}`);
  const existants = (sujetsLus ?? []) as SujetExistant[];

  const listeArticles = articles.map((a, i) => `[${i}] (${a.source}) ${a.titre}${a.chapo ? " — " + a.chapo.slice(0, 120) : ""}`).join("\n");
  const listeSujets = existants.length ? existants.map((s) => `#${s.id} ${s.cle} : ${s.titre}`).join("\n") : "(aucun)";

  const { groupes } = await demanderJson({
    modele: reglages.mistral.modeleTexteLeger,
    schema: groupesSchema,
    nomSchema: "groupes",
    temperature: 0.2,
    systeme:
      "Tu regroupes des articles de presse française qui parlent du MÊME événement précis (même fait, même jour). " +
      "Deux articles sur le même thème général mais sur des faits différents ne sont PAS dans le même groupe.",
    utilisateur:
      `Regroupe les articles ci-dessous. Chaque groupe contient les indices des articles du même événement, une clé courte en minuscules ` +
      `séparées par des tirets (ex. budget-2027-vote-assemblee) un titre neutre et la catégorie du SUJET (politique = partis, élus, élections, gouvernement ; france = actualité nationale non politique, monde = international, sport, tech, culture, insolite, economie), pas celle du média. Un article seul forme son propre groupe. ` +
      `Chaque indice apparaît dans un seul groupe. Si un groupe correspond à un sujet existant de la liste, donne son identifiant dans ` +
      `"sujetExistantId", sinon null.\n\nSujets existants (7 derniers jours) :\n${listeSujets}\n\nArticles :\n${listeArticles}`,
  });

  const affectes = new Set<number>();
  const groupesValides: { cle: string; titre: string; categorie: string | null; membres: ArticleBase[]; existantId: number | null }[] = [];
  const idsExistants = new Set(existants.map((s) => s.id));
  for (const g of groupes) {
    const membres = g.indices.filter((i) => i >= 0 && i < articles.length && !affectes.has(i));
    if (membres.length === 0) continue;
    membres.forEach((i) => affectes.add(i));
    groupesValides.push({
      cle: g.cle,
      titre: g.titre,
      categorie: g.categorie,
      membres: membres.map((i) => articles[i]),
      existantId: g.sujetExistantId !== null && idsExistants.has(g.sujetExistantId) ? g.sujetExistantId : null,
    });
  }
  const aReclasser: ArticleBase[] = [];
  for (const g of groupesValides) {
    const { gardes, detaches } = verifierGroupe(g.membres);
    g.membres = gardes;
    aReclasser.push(...detaches);
    if (gardes.length) g.titre = titreCoherent(g.titre, gardes);
  }
  const groupesFinaux = groupesValides.filter((g) => g.membres.length > 0);
  groupesValides.length = 0;
  groupesValides.push(...groupesFinaux);
  for (const a of aReclasser) groupesValides.push({ cle: `article-${a.id}`, titre: a.titre.slice(0, 120), categorie: a.categorie, membres: [a], existantId: null });
  articles.forEach((a, i) => {
    if (!affectes.has(i)) groupesValides.push({ cle: `article-${a.id}`, titre: a.titre.slice(0, 120), categorie: a.categorie, membres: [a], existantId: null });
  });

  let sujetsCrees = 0;
  let rattaches = 0;
  const sujetsTouches = new Set<number>();
  for (const g of groupesValides) {
    let sujetId = g.existantId;
    if (sujetId === null) {
      const { data, error } = await supabase
        .from("sujets")
        .insert({ cle: g.cle, titre: g.titre, categorie: g.categorie ?? categorieMajoritaire(g.membres), nombre_sources: 1 })
        .select("id")
        .single();
      if (error) throw new Error(`Création du sujet : ${error.message}`);
      sujetId = data.id as number;
      sujetsCrees++;
    } else {
      rattaches += g.membres.length;
    }
    const { error } = await supabase.from("articles").update({ sujet_id: sujetId }).in("id", g.membres.map((m) => m.id));
    if (error) throw new Error(`Rattachement des articles : ${error.message}`);
    sujetsTouches.add(sujetId);
  }

  let multi = 0;
  for (const id of sujetsTouches) {
    const { data, error } = await supabase.from("articles").select("source").eq("sujet_id", id);
    if (error) throw new Error(`Comptage des sources : ${error.message}`);
    const n = new Set((data ?? []).map((d) => d.source as string)).size;
    if (n > 1) multi++;
    await supabase.from("sujets").update({ nombre_sources: n }).eq("id", id);
  }

  return { articlesTraites: articles.length, sujetsCrees, articlesRattachesAExistants: rattaches, sujetsMultiSources: multi };
}
