export type StyleCarte = {
  fond: string;
  carteFond: string;
  carteBordure: string;
  carteEpaisseur: number;
  carteOmbre: string;
  texte: string;
  accent: string;
  point: string;
  ombreFond: string;
  vert: string;
};

export const FOND_PAPIER = "#f4ead5";
export const ENCRE = "#141414";

export const styleCarte = (couleur: string): StyleCarte => ({
  fond: FOND_PAPIER,
  carteFond: "#fffdf7",
  carteBordure: ENCRE,
  carteEpaisseur: 8,
  carteOmbre: `16px 16px 0 ${ENCRE}`,
  texte: ENCRE,
  accent: couleur,
  point: "#fffdf7",
  ombreFond: "#ffd23f",
  vert: "#16a34a",
});
