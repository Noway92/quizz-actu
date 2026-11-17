import { existsSync } from "node:fs";
import { join } from "node:path";
import { LETTRES, REACTIONS, textesIntro, textesOutro, texteLettreReponse, texteNumeroQuestion } from "./textes.js";

export const DOSSIER_PHRASES = "voix/phrases";
const EXTENSIONS = ["wav", "mp3", "m4a", "flac", "ogg"];

export interface PhraseFixe {
  id: string;
  texte: string;
}

const sansBalises = (t: string) => t.replace(/\[[^\]]*\]\s*/g, "");

export const CATALOGUE: PhraseFixe[] = [
  { id: "intro", texte: sansBalises(textesIntro()) },
  ...Array.from({ length: 10 }, (_, i) => ({ id: `question-${i + 1}`, texte: sansBalises(texteNumeroQuestion(i + 1)) })),
  ...LETTRES.map((l, i) => ({ id: `reponse-${l}`, texte: sansBalises(texteLettreReponse(i)) })),
  ...Object.entries(REACTIONS).flatMap(([niveau, phrases]) => phrases.map((texte, i) => ({ id: `reaction-${niveau}-${i + 1}`, texte }))),
  { id: "outro", texte: sansBalises(textesOutro()) },
];

export function fichierPhraseFixe(id: string, dossier = DOSSIER_PHRASES): string | null {
  for (const ext of EXTENSIONS) {
    const chemin = join(dossier, `${id}.${ext}`);
    if (existsSync(chemin)) return chemin;
  }
  return null;
}

export const phrasesPresentes = (dossier = DOSSIER_PHRASES) => CATALOGUE.filter((p) => fichierPhraseFixe(p.id, dossier));

export function reactionFixe(niveau: "facile" | "moyen" | "difficile", index: number, dossier = DOSSIER_PHRASES): string | null {
  const dispo = REACTIONS[niveau].map((_, i) => fichierPhraseFixe(`reaction-${niveau}-${i + 1}`, dossier)).filter((f): f is string => f !== null);
  return dispo.length ? dispo[index % dispo.length] : null;
}
