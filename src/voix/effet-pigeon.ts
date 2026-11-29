import { execFileSync } from "node:child_process";
import { copyFileSync } from "node:fs";

export const DEMI_TONS_PIGEON = 2.2;
export const FREQUENCE_PIGEON = 24000;

// Construit le filtre ffmpeg « Pigeon reporter » : léger pitch-shift (+2 à +3 demi-tons) à durée constante + passe-bande micro radio, 100 % intelligible.
export function construireFiltrePigeonReporter(taux = FREQUENCE_PIGEON, demiTons = DEMI_TONS_PIGEON): string {
  const facteur = 2 ** (demiTons / 12);
  const tauxDecale = Math.round(taux * facteur);
  const tempoCompense = (1 / facteur).toFixed(4);
  return [
    `asetrate=${tauxDecale}`,
    `aresample=${taux}`,
    `atempo=${tempoCompense}`,
    "highpass=f=280",
    "lowpass=f=4200",
    "acompressor=threshold=-18dB:ratio=3:attack=5:release=50",
    "aformat=channel_layouts=mono",
    "loudnorm=I=-16:TP=-1.5:LRA=11",
  ].join(",");
}

export function appliquerEffetPigeonReporter(entree: string, sortie: string, demiTons = DEMI_TONS_PIGEON): void {
  const filtre = construireFiltrePigeonReporter(FREQUENCE_PIGEON, demiTons);
  try {
    execFileSync("ffmpeg", ["-y", "-v", "error", "-i", entree, "-af", filtre, "-ar", String(FREQUENCE_PIGEON), "-ac", "1", sortie]);
  } catch (e) {
    if (entree.endsWith(".wav")) copyFileSync(entree, sortie);
    else throw e;
  }
}

export interface ContexteReporter {
  categorie: string;
  difficulte: number;
  funFact?: string;
}

// Détermine si le Pigeon intervient comme reporter sur cette question (fun fact bonus, passage niveau expert Q8 ou ouverture édition spéciale).
export function texteInterventionReporter(q: ContexteReporter, numero: number, editionSpeciale = false): string | null {
  if (q.funFact && q.funFact.trim().length >= 5) return q.funFact.trim();
  if (numero === 8) return "Attention, on passe au niveau expert !";
  if (editionSpeciale && numero === 1) return "Flash info spécial aujourd'hui, accroche-toi !";
  return null;
}
