import { licenceAcceptee, licenceExigeCredit, sansBalises, titrePertinent } from "./regles.js";

export interface ImageTrouvee {
  url: string;
  source: "wikimedia" | "pexels";
  titre: string;
  auteur: string;
  licence: string;
  pageUrl: string;
  credit: string;
}

const UA = "QuizActuBot/0.1 (https://github.com/Noway92/quizz-actu)";
const LARGEUR_MIN = 600;

async function json<T>(url: string, entetes: Record<string, string> = {}): Promise<T> {
  for (let essai = 1; essai <= 3; essai++) {
    const r = await fetch(url, { headers: { "User-Agent": UA, ...entetes }, signal: AbortSignal.timeout(20_000) });
    if (r.ok) return (await r.json()) as T;
    if (r.status !== 429 && r.status < 500) throw new Error(`HTTP ${r.status} sur ${new URL(url).hostname}`);
    await new Promise((ok) => setTimeout(ok, 1500 * essai));
  }
  throw new Error(`Indisponible : ${new URL(url).hostname}`);
}

interface PagesWiki {
  query?: { pages?: Record<string, { title: string; index?: number; pageimage?: string; thumbnail?: { source: string; width: number; height: number } }> };
}
interface InfoCommons {
  query?: { pages?: Record<string, { imageinfo?: { mime?: string; extmetadata?: Record<string, { value?: string }> }[] }> };
}

export async function chercherSurWikipedia(entite: string, langue: "fr" | "en" = "fr"): Promise<ImageTrouvee | null> {
  const p = new URLSearchParams({
    action: "query", format: "json", generator: "search", gsrsearch: entite, gsrlimit: "4", gsrnamespace: "0",
    prop: "pageimages", piprop: "name|thumbnail", pithumbsize: "1000", pilicense: "free", redirects: "1",
  });
  const res = await json<PagesWiki>(`https://${langue}.wikipedia.org/w/api.php?${p}`);
  const pages = Object.values(res.query?.pages ?? {}).sort((a, b) => (a.index ?? 99) - (b.index ?? 99));

  for (const page of pages) {
    if (!page.pageimage || !page.thumbnail || page.thumbnail.width < LARGEUR_MIN) continue;
    if (!titrePertinent(entite, page.title)) continue;

    const fichier = `File:${page.pageimage.replace(/_/g, " ")}`;
    const q = new URLSearchParams({
      action: "query", format: "json", titles: fichier, prop: "imageinfo", iiprop: "extmetadata|mime",
      iiextmetadatafilter: "LicenseShortName|Artist|Credit|NonFree",
    });
    const info = await json<InfoCommons>(`https://commons.wikimedia.org/w/api.php?${q}`);
    const meta = Object.values(info.query?.pages ?? {})[0]?.imageinfo?.[0];
    if (!meta || !/^image\/(jpeg|png|webp)$/.test(meta.mime ?? "")) continue;
    const m = meta.extmetadata ?? {};
    if (m.NonFree?.value === "true") continue;
    const licence = sansBalises(m.LicenseShortName?.value);
    if (!licenceAcceptee(licence)) continue;

    const auteur = sansBalises(m.Artist?.value) || sansBalises(m.Credit?.value) || "Auteur inconnu";
    const pageUrl = `https://commons.wikimedia.org/wiki/${encodeURIComponent(fichier.replace(/ /g, "_"))}`;
    return {
      url: page.thumbnail.source,
      source: "wikimedia",
      titre: page.title,
      auteur,
      licence,
      pageUrl,
      credit: licenceExigeCredit(licence) ? `${auteur}, ${licence}, via Wikimedia Commons` : `${licence}, via Wikimedia Commons`,
    };
  }
  return null;
}

interface ReponsePexels {
  photos?: { url: string; photographer: string; alt?: string; width: number; src: { large2x: string; large: string } }[];
}

export async function chercherSurPexels(motsCle: string): Promise<ImageTrouvee | null> {
  const cle = (process.env.PEXELS_CLE_API ?? "").trim();
  if (!cle || !motsCle.trim()) return null;
  const p = new URLSearchParams({ query: motsCle, orientation: "landscape", per_page: "5", locale: "fr-FR" });
  const res = await json<ReponsePexels>(`https://api.pexels.com/v1/search?${p}`, { Authorization: cle });
  const photo = res.photos?.find((x) => x.width >= LARGEUR_MIN);
  if (!photo) return null;
  return {
    url: photo.src.large,
    source: "pexels",
    titre: photo.alt ?? motsCle,
    auteur: photo.photographer,
    licence: "Licence Pexels",
    pageUrl: photo.url,
    credit: `Photo : ${photo.photographer}, Pexels`,
  };
}

export async function telecharger(url: string): Promise<{ octets: Buffer; extension: string }> {
  const r = await fetch(url, { headers: { "User-Agent": UA }, signal: AbortSignal.timeout(30_000) });
  if (!r.ok) throw new Error(`Téléchargement impossible (HTTP ${r.status})`);
  const type = r.headers.get("content-type") ?? "";
  const extension = type.includes("png") ? "png" : type.includes("webp") ? "webp" : "jpg";
  return { octets: Buffer.from(await r.arrayBuffer()), extension };
}
