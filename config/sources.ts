export type Categorie = "france" | "monde" | "sport" | "tech" | "culture" | "insolite" | "economie";

export interface Source {
  id: string;
  nom: string;
  url: string;
  categorie: Categorie;
  poids: number;
}

export const sources: Source[] = [
  { id: "franceinfo", nom: "franceinfo", url: "https://www.francetvinfo.fr/titres.rss", categorie: "france", poids: 1 },
  { id: "lemonde", nom: "Le Monde", url: "https://www.lemonde.fr/rss/une.xml", categorie: "france", poids: 1 },
  { id: "20minutes", nom: "20 Minutes", url: "https://www.20minutes.fr/feeds/rss-une.xml", categorie: "france", poids: 1 },
  { id: "leparisien", nom: "Le Parisien", url: "https://feeds.leparisien.fr/leparisien/rss", categorie: "france", poids: 1 },
  { id: "ouestfrance", nom: "Ouest-France", url: "https://www.ouest-france.fr/rss/une", categorie: "france", poids: 1 },
  { id: "liberation", nom: "Libération", url: "https://www.liberation.fr/arc/outboundfeeds/rss-all/collection/accueil-une/?outputType=xml", categorie: "france", poids: 1 },
  { id: "lequipe", nom: "L'Équipe", url: "https://dwh.lequipe.fr/api/edito/rss?path=/", categorie: "sport", poids: 1 },
  { id: "numerama", nom: "Numerama", url: "https://www.numerama.com/feed/", categorie: "tech", poids: 1 },
  { id: "franceculture", nom: "France Culture", url: "https://www.radiofrance.fr/franceculture/rss", categorie: "culture", poids: 1 },
  { id: "franceinfo-monde", nom: "franceinfo Monde", url: "https://www.francetvinfo.fr/monde.rss", categorie: "monde", poids: 1 },
  { id: "20minutes-insolite", nom: "20 Minutes Insolite", url: "https://www.20minutes.fr/feeds/rss-insolite.xml", categorie: "insolite", poids: 1 },
];
