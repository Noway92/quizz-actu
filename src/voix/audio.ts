import { execFileSync } from "node:child_process";

export function dureeWav(wav: Buffer): number {
  if (wav.toString("ascii", 0, 4) === "RIFF") {
    let pos = 12;
    let octetsParSeconde = 0;
    while (pos + 8 <= wav.length) {
      const id = wav.toString("ascii", pos, pos + 4);
      const taille = wav.readUInt32LE(pos + 4);
      if (id === "fmt ") octetsParSeconde = wav.readUInt32LE(pos + 16);
      if (id === "data" && octetsParSeconde > 0) {
        const octets = taille === 0 || taille === 0xffffffff || pos + 8 + taille > wav.length ? wav.length - (pos + 8) : taille;
        return octets / octetsParSeconde;
      }
      pos += 8 + taille + (taille % 2);
    }
  }
  throw new Error("WAV illisible : durée introuvable");
}

export function dureeFichier(fichier: string): number {
  const sortie = execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", fichier]).toString();
  return Number(sortie.trim());
}
