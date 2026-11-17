import { clientSupabase } from "../lib/supabase.js";
import type { Article } from "./articles.js";

export interface BilanStockage {
  recus: number;
  nouveaux: number;
  dejaVus: number;
}

const TAILLE_LOT = 25;

export async function enregistrerArticles(articles: Article[]): Promise<BilanStockage> {
  const supabase = clientSupabase();
  let nouveaux = 0;

  for (let i = 0; i < articles.length; i += TAILLE_LOT) {
    const lot = articles.slice(i, i + TAILLE_LOT);
    const urls = lot.map((a) => a.url);

    const { data: existants, error: erreurLecture } = await supabase.from("articles").select("url").in("url", urls);
    if (erreurLecture) throw new Error(`Lecture des articles : ${erreurLecture.message}`);
    const connues = new Set((existants ?? []).map((e) => e.url as string));

    const aInserer = lot
      .filter((a) => !connues.has(a.url))
      .map((a) => ({
        url: a.url,
        source: a.source,
        titre: a.titre,
        chapo: a.chapo,
        publie_le: a.publieLe?.toISOString() ?? null,
        categorie: a.categorie,
        hash_titre: a.hashTitre,
      }));
    if (aInserer.length === 0) continue;

    const { error } = await supabase.from("articles").upsert(aInserer, { onConflict: "url", ignoreDuplicates: true });
    if (error) throw new Error(`Écriture des articles : ${error.message}`);
    nouveaux += aInserer.length;
  }

  return { recus: articles.length, nouveaux, dejaVus: articles.length - nouveaux };
}
