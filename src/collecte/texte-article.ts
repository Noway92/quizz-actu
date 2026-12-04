import * as cheerio from "cheerio";
import { recuperer } from "../lib/http.js";

const SELECTEURS_PARASITES = [
  "script", "style", "nav", "footer", "aside", "figure", "form", "noscript", "iframe",
  '[role="complementary"]', '[class*="related"]', '[class*="recommand"]',
  '[class*="a-lire"]', '[class*="lire-aussi"]', '[class*="newsletter"]',
  '[class*="partage"]', '[class*="share"]',
].join(", ");

export function extraireTexteHtml(html: string, chapo: string, maxCar = 6000): string {
  const $ = cheerio.load(html);
  $(SELECTEURS_PARASITES).remove();
  // On ne retient que le premier <article> (principal) pour éviter d'aspirer les cartes « À lire aussi » de la page.
  const principal = $("main article").first().length ? $("main article").first() : $("article").first();
  const racine = principal.length ? principal : $("body");
  const paragraphes = racine
    .find("p")
    .filter((_, p) => {
      const el = $(p);
      const texte = el.text().replace(/\s+/g, " ").trim();
      if (texte.length <= 60) return false;
      // Écarte les encarts dont tout le paragraphe est un simple lien vers un autre article.
      const texteLiens = el.find("a").text().replace(/\s+/g, " ").trim();
      return texteLiens.length < texte.length * 0.85;
    })
    .map((_, p) => $(p).text().replace(/\s+/g, " ").trim())
    .get();
  const texte = [chapo, ...paragraphes].join("\n").slice(0, maxCar);
  return texte.length > chapo.length + 200 ? texte : chapo;
}

export async function texteArticle(url: string, chapo: string, maxCar = 6000): Promise<string> {
  try {
    const html = await (await recuperer(url)).text();
    return extraireTexteHtml(html, chapo, maxCar);
  } catch {
    return chapo;
  }
}
