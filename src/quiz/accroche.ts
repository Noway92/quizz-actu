import { estPolitique, estSensible, normaliserTexte } from "./filtres.js";

// L'accroche parlée et affichée en ouverture. Base retenue le 2026-12-05 : « Non, tu n'as pas vraiment suivi l'actu cette semaine. »,
// suivie de la relance « Prouve-moi le contraire. » (jamais « Tu fais combien ? »). Plus de génération par Mistral : texte fixe et gratuit.
export const BASE_ACCROCHE = "Non, tu n'as pas vraiment suivi l'actu cette semaine.";
export const RELANCES_ACCROCHE = ["Prouve-moi le contraire."] as const;
export const ACCROCHES_DEFAUT = RELANCES_ACCROCHE.map((r) => `${BASE_ACCROCHE} ${r}`);
const FORMULATIONS_INTERDITES = [/\btu fais combien\b/i, /\bcombien tu fais\b/i, /\bvous faites combien\b/i];

export function estAccrocheValide(texte: string | undefined): texte is string {
  if (!texte) return false;
  const propre = texte.trim();
  if (propre.length < 6 || propre.length > 140) return false;
  const mots = propre.split(/\s+/).filter(Boolean);
  if (mots.length > 22) return false;
  const norm = normaliserTexte(propre);
  if (FORMULATIONS_INTERDITES.some((r) => r.test(norm))) return false;
  if (estPolitique(propre) || estSensible(propre)) return false;
  return true;
}

const empreinteDate = (date: string) => {
  let h = 2166136261;
  for (let i = 0; i < date.length; i++) h = Math.imul(h ^ date.charCodeAt(i), 16777619);
  return h >>> 0;
};

export function accrocheParDefaut(date: string): string {
  return ACCROCHES_DEFAUT[empreinteDate(date || "2026-01-01") % ACCROCHES_DEFAUT.length];
}

export function resoudreAccroche(accroche: string | undefined, date: string): string {
  return estAccrocheValide(accroche) ? accroche.trim() : accrocheParDefaut(date);
}
