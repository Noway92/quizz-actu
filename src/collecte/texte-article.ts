import * as cheerio from "cheerio";
import { recuperer } from "../lib/http.js";

export async function texteArticle(url: string, chapo: string, maxCar = 6000): Promise<string> {
  try {
    const html = await (await recuperer(url)).text();
    const $ = cheerio.load(html);
    $("script, style, nav, footer, aside, figure").remove();
    const racine = $("article").length ? $("article") : $("body");
    const paragraphes = racine
      .find("p")
      .map((_, p) => $(p).text().replace(/\s+/g, " ").trim())
      .get()
      .filter((p) => p.length > 60);
    const texte = [chapo, ...paragraphes].join("\n").slice(0, maxCar);
    return texte.length > chapo.length + 200 ? texte : chapo;
  } catch {
    return chapo;
  }
}
