const sansAccent = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

export const normaliser = (s: string) => sansAccent(s).replace(/[^a-z0-9]+/g, " ").trim();

// Licences réutilisables par une vidéo commerciale : domaine public, CC0, CC BY, CC BY-SA (jamais NC ni ND).
export function licenceAcceptee(licence: string | undefined): boolean {
  if (!licence) return false;
  const l = normaliser(licence);
  if (/\b(nc|nd)\b/.test(l)) return false;
  return /^(cc0|public domain|pd\b|cc by\b|cc by sa\b|attribution)/.test(l);
}

export const licenceExigeCredit = (licence: string) => /\bby\b/.test(normaliser(licence));

// L'image ne doit jamais donner la réponse : le sujet ne peut être ni un des choix ni contenir l'un d'eux.
export function revelerReponse(entite: string, choix: string[]): boolean {
  const e = normaliser(entite);
  if (!e) return false;
  return choix.some((c) => {
    const n = normaliser(c);
    if (n.length < 3) return false;
    return e === n || ` ${e} `.includes(` ${n} `) || ` ${n} `.includes(` ${e} `);
  });
}

// La page trouvée par la recherche doit partager au moins un mot significatif avec le sujet demandé.
export function titrePertinent(entite: string, titre: string): boolean {
  const mots = normaliser(entite).split(" ").filter((m) => m.length >= 4);
  if (!mots.length) return normaliser(titre).includes(normaliser(entite));
  const t = normaliser(titre);
  return mots.some((m) => t.includes(m));
}

export const sansBalises = (html: string | undefined) =>
  (html ?? "")
    .replace(/<[^>]*>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
