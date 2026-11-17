import { writeFile } from "node:fs/promises";
import { fidelite, transcrire } from "./controle.js";
import { preparerTexteOral } from "./texte-oral.js";
import { synthetiser } from "./voxtral.js";

export const SEUIL_FIDELITE = 0.85;
export const SEUIL_FIDELITE_COURT = 0.7;

// Un clip de quelques mots (une réponse) a trop peu de mots pour viser 85 % : un seul mot de travers fait déjà 75 %.
export const seuilPour = (texte: string) => (texte.replace(/\[[^\]]*\]/g, " ").trim().split(/\s+/).length <= 4 ? SEUIL_FIDELITE_COURT : SEUIL_FIDELITE);
export const NB_ESSAIS_VOIX = 3;

export interface ResultatSynthese {
  fidelite: number;
  essais: number;
  entendu: string;
}

const balises = /^((?:\[[^\]]*\]\s*)*)(.*)$/s;

// Prépare le texte pour l'oral (en gardant les balises d'émotion), synthétise, vérifie par transcription et retente si des mots sont avalés ou inventés.
export async function synthetiserControle(texte: string, voixId: string, chemin: string): Promise<ResultatSynthese> {
  const [, tags, corps] = texte.match(balises)!;
  const oral = preparerTexteOral(corps);
  let meilleur: { wav: Buffer; fidelite: number; entendu: string } | null = null;
  let essais = 0;

  while (essais < NB_ESSAIS_VOIX) {
    essais++;
    const wav = await synthetiser(`${tags}${oral}`, voixId);
    await writeFile(chemin, wav);
    const entendu = await transcrire(chemin);
    const note = fidelite(corps, entendu);
    if (!meilleur || note > meilleur.fidelite) meilleur = { wav, fidelite: note, entendu };
    if (note >= seuilPour(corps)) break;
  }

  await writeFile(chemin, meilleur!.wav);
  return { fidelite: meilleur!.fidelite, essais, entendu: meilleur!.entendu };
}
