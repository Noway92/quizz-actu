import { execFileSync } from "node:child_process";
import { copyFileSync } from "node:fs";
import { reglages } from "../../config/reglages.js";

// Assemble plusieurs clips (phrase enregistrée, voix clonée) en un seul WAV mono 24 kHz, volume égalisé, avec une courte pause entre les clips.
export function assembler(clips: string[], sortie: string, pauseSecondes = 0.12, vitesse: number = reglages.voix.vitesse) {
  if (clips.length === 0) throw new Error("Aucun clip à assembler");
  const tempo = vitesse !== 1 ? `,atempo=${vitesse}` : "";
  const filtres = clips.map((_, i) => `[${i}:a]silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.05,areverse,silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.05,areverse${tempo},aresample=24000,aformat=channel_layouts=mono,loudnorm=I=-16:TP=-1.5:LRA=11${i < clips.length - 1 ? `,apad=pad_dur=${pauseSecondes}` : ""}[a${i}]`);
  const entrees = clips.map((_, i) => `[a${i}]`).join("");
  const graphe = [...filtres, `${entrees}concat=n=${clips.length}:v=0:a=1[sortie]`].join(";");
  try {
    execFileSync("ffmpeg", ["-y", "-v", "error", ...clips.flatMap((c) => ["-i", c]), "-filter_complex", graphe, "-map", "[sortie]", "-ar", "24000", "-ac", "1", sortie]);
  } catch (e) {
    if (clips.length === 1 && clips[0].endsWith(".wav")) copyFileSync(clips[0], sortie);
    else throw e;
  }
}
