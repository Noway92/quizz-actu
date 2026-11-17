import { collecterTout, ecrireSortie } from "./articles.js";
import { enregistrerArticles } from "./stockage.js";

const sansBase = process.argv.includes("--sans-base");

const { articles, rapport } = await collecterTout();
await ecrireSortie("articles.json", articles);
await ecrireSortie("rapport-collecte.json", rapport);

for (const r of rapport) console.log(`${r.ok ? "OK" : "KO"}  ${r.source.padEnd(20)} ${r.ok ? r.articles + " articles" : r.erreur}`);
console.log(`${articles.length} articles uniques de moins de 24 h écrits dans sorties/`);

if (!sansBase) {
  const bilan = await enregistrerArticles(articles);
  console.log(`Supabase : ${bilan.nouveaux} nouveaux, ${bilan.dejaVus} déjà connus`);
}
