import { estPolitique, estSensible, normaliserTexte } from "./filtres.js";

// Accroches variées de secours si un ancien quiz.json n'a pas d'accroche générée (jamais « Tu fais combien ? »).
export const ACCROCHES_DEFAUT = [
  "L'actu du jour en 10 défis chrono !",
  "10 questions pour briller au café !",
  "As-tu vraiment suivi les infos ?",
  "Teste ton radar à actu en 10 coups !",
  "Le Pigeon a glissé 3 questions pièges !",
  "Prêt pour le briefing actu du matin ?",
  "Ton bulletin actu : 10 défis rapides !",
  "Qui décroche le titre de Rédac' chef ?",
] as const;

const FORMULATIONS_INTERDITES = [/\btu fais combien\b/i, /\bcombien tu fais\b/i, /\bvous faites combien\b/i];

export function estAccrocheValide(texte: string | undefined): texte is string {
  if (!texte) return false;
  const propre = texte.trim();
  if (propre.length < 6 || propre.length > 80) return false;
  const mots = propre.split(/\s+/).filter(Boolean);
  if (mots.length > 12) return false;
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
