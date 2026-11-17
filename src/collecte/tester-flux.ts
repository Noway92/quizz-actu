import { sources } from "../../config/sources.js";
import { reglages } from "../../config/reglages.js";
import { recuperer } from "../lib/http.js";
import { analyserFlux } from "./rss.js";

const limite = Date.now() - reglages.fraicheurHeures * 3600_000;

for (const source of sources) {
  try {
    const xml = await (await recuperer(source.url)).text();
    const articles = analyserFlux(xml);
    const recents = articles.filter((a) => a.publieLe && a.publieLe.getTime() >= limite);
    const avecChapo = articles.filter((a) => a.chapo.length > 40);
    const longueurMoyenne = articles.length
      ? Math.round(articles.reduce((s, a) => s + a.chapo.length, 0) / articles.length)
      : 0;
    console.log(
      `OK  ${source.id.padEnd(20)} ${String(articles.length).padStart(3)} articles, ${String(recents.length).padStart(3)} < ${reglages.fraicheurHeures} h, ` +
        `${avecChapo.length} chapôs utiles (moy. ${longueurMoyenne} car.)`,
    );
  } catch (erreur) {
    console.log(`KO  ${source.id.padEnd(20)} ${(erreur as Error).message}`);
  }
}
