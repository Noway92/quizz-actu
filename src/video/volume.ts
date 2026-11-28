import { execFileSync } from "node:child_process";

const FREQUENCE = 16000;

// Volume de la voix image par image (0 à 1), pour ouvrir le bec de la mascotte au rythme de la parole.
export function enveloppe(echantillons: Int16Array, frequence: number, fps: number): number[] {
  const parImage = Math.max(1, Math.round(frequence / fps));
  const rms: number[] = [];
  for (let debut = 0; debut < echantillons.length; debut += parImage) {
    const fin = Math.min(echantillons.length, debut + parImage);
    let somme = 0;
    for (let i = debut; i < fin; i++) somme += echantillons[i] * echantillons[i];
    rms.push(Math.sqrt(somme / (fin - debut)) / 32768);
  }
  // Référence au 95e centile plutôt qu'au maximum : un pic isolé ne doit pas écraser le reste de la phrase.
  const tries = [...rms].sort((a, b) => a - b);
  const reference = tries[Math.floor(tries.length * 0.95)] || 1;
  let precedent = 0;
  return rms.map((v) => {
    const brut = Math.min(1, v / reference);
    const lisse = brut > precedent ? brut : precedent * 0.55 + brut * 0.45;
    precedent = lisse;
    return lisse < 0.12 ? 0 : Math.round(lisse * 100) / 100;
  });
}

export function volumesDuFichier(fichier: string, fps: number): number[] {
  const brut = execFileSync("ffmpeg", ["-v", "error", "-i", fichier, "-ac", "1", "-ar", String(FREQUENCE), "-f", "s16le", "-"], { maxBuffer: 1 << 28 });
  const echantillons = new Int16Array(brut.buffer, brut.byteOffset, Math.floor(brut.byteLength / 2));
  return enveloppe(echantillons, FREQUENCE, fps);
}
