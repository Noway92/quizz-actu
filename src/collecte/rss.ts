import { XMLParser } from "fast-xml-parser";
import * as cheerio from "cheerio";

export interface ArticleBrut {
  url: string;
  titre: string;
  chapo: string;
  publieLe: Date | null;
}

const analyseur = new XMLParser({ ignoreAttributes: false, textNodeName: "#texte", processEntities: true });

const enTableau = <T>(v: T | T[] | undefined): T[] => (v === undefined ? [] : Array.isArray(v) ? v : [v]);

function texte(valeur: unknown): string {
  if (valeur == null) return "";
  if (typeof valeur === "object") return texte((valeur as Record<string, unknown>)["#texte"]);
  return String(valeur);
}

function nettoyer(html: string): string {
  return cheerio.load(`<div>${html}</div>`)("div").text().replace(/\s+/g, " ").trim();
}

function lien(item: Record<string, unknown>): string {
  const l = item.link;
  if (typeof l === "string") return l.trim();
  for (const e of enTableau(l as unknown)) {
    const o = e as Record<string, unknown>;
    if (typeof e === "string") return e.trim();
    if (o["@_href"] && (!o["@_rel"] || o["@_rel"] === "alternate")) return String(o["@_href"]);
  }
  return texte(item.guid).trim();
}

export function analyserFlux(xml: string): ArticleBrut[] {
  const doc = analyseur.parse(xml);
  const items: Record<string, unknown>[] = doc.rss
    ? enTableau(doc.rss.channel?.item)
    : doc.feed
      ? enTableau(doc.feed.entry)
      : enTableau(doc["rdf:RDF"]?.item);

  const articles: ArticleBrut[] = [];
  for (const item of items) {
    const url = lien(item);
    const titre = nettoyer(texte(item.title));
    if (!url || !titre) continue;
    const chapo = nettoyer(texte(item.description ?? item.summary ?? item["content:encoded"] ?? item.content));
    const dateBrute = texte(item.pubDate ?? item.published ?? item.updated ?? item["dc:date"]);
    const date = dateBrute ? new Date(dateBrute) : null;
    articles.push({ url, titre, chapo, publieLe: date && !isNaN(date.getTime()) ? date : null });
  }
  return articles;
}
