import { reglages } from "../../config/reglages.js";

const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];

export const dateLongue = (iso: string) => {
  const [a, m, j] = iso.split("-").map(Number);
  return `${j === 1 ? "1er" : j} ${MOIS[m - 1]} ${a}`;
};

export interface QuestionLegende {
  categorie: string;
  sources?: { source: string; url: string }[];
}

const uniques = (valeurs: (string | undefined | null)[]) => [...new Set(valeurs.filter((v): v is string => !!v?.trim()))];

// Légende TikTok : accroche, sources et crédits des images (obligatoires pour les licences CC BY), puis hashtags.
export function construireLegende(
  date: string,
  questions: QuestionLegende[],
  credits: (string | null | undefined)[],
  adresseSite?: string,
  avecSources: boolean = reglages.publication.legendeAvecSources,
): string {
  const { hashtags, hashtagsCategorie, maxHashtags, longueurMaxLegende } = reglages.publication;
  const tags = uniques([...hashtags, ...questions.map((q) => hashtagsCategorie[q.categorie])]).slice(0, maxHashtags).join(" ");
  const tete = [
    `Quiz Actu du ${dateLongue(date)} : alors, ça te fait combien sur ${questions.length} ?`,
    adresseSite ? `Rejoue le quiz : ${adresseSite}` : null,
  ].filter(Boolean).join("\n");
  const sources = avecSources ? uniques(questions.flatMap((q) => (q.sources ?? []).map((s) => s.source))) : [];
  const images = avecSources ? uniques(credits) : [];

  const assembler = (listeImages: string[]) =>
    [tete, sources.length ? `Sources : ${sources.join(", ")}` : null, listeImages.length ? `Images : ${listeImages.join(" · ")}` : null, tags]
      .filter(Boolean)
      .join("\n\n");

  // Si c'est trop long, on retire des crédits plutôt que de couper au milieu d'un mot : le site affiche tous les crédits sous les images.
  let garde = images.length;
  let texte = assembler(images);
  while (texte.length > longueurMaxLegende && garde > 0) {
    garde--;
    texte = assembler([...images.slice(0, garde), `+ ${images.length - garde} autres crédits sur le site`]);
  }
  return texte.slice(0, longueurMaxLegende);
}
