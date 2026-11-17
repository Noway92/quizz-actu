import { reglages } from "../../config/reglages.js";

const dernierAppel = new Map<string, number>();

const attendre = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function recuperer(url: string, options: RequestInit = {}): Promise<Response> {
  const { delaiMaxMs, tentatives, pauseParHoteMs, userAgent } = reglages.http;
  const hote = new URL(url).host;
  let derniereErreur: unknown;

  for (let essai = 1; essai <= tentatives; essai++) {
    const pause = pauseParHoteMs - (Date.now() - (dernierAppel.get(hote) ?? 0));
    if (pause > 0) await attendre(pause);
    dernierAppel.set(hote, Date.now());

    try {
      const reponse = await fetch(url, {
        ...options,
        headers: {
          "User-Agent": userAgent,
          Accept: "application/rss+xml, application/xml, text/xml, text/html;q=0.8, */*;q=0.5",
          "Accept-Language": "fr-FR,fr;q=0.9",
          ...options.headers,
        },
        signal: AbortSignal.timeout(delaiMaxMs),
      });
      if (reponse.ok) return reponse;
      if (reponse.status !== 429 && reponse.status < 500) {
        throw new Error(`HTTP ${reponse.status} pour ${url}`);
      }
      const retryAfter = Number(reponse.headers.get("retry-after"));
      derniereErreur = new Error(`HTTP ${reponse.status} pour ${url}`);
      await attendre(retryAfter > 0 ? retryAfter * 1000 : 1000 * essai);
    } catch (erreur) {
      if (erreur instanceof Error && erreur.message.startsWith("HTTP 4")) throw erreur;
      derniereErreur = erreur;
      await attendre(1000 * essai);
    }
  }
  throw derniereErreur instanceof Error ? derniereErreur : new Error(`Échec de ${url}`);
}
