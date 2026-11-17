import { mkdir, writeFile } from "node:fs/promises";

const FREQ = 44100;

function wav(echantillons: Float32Array): Buffer {
  const donnees = Buffer.alloc(echantillons.length * 2);
  echantillons.forEach((v, i) => donnees.writeInt16LE(Math.round(Math.max(-1, Math.min(1, v)) * 32767), i * 2));
  const entete = Buffer.alloc(44);
  entete.write("RIFF", 0);
  entete.writeUInt32LE(36 + donnees.length, 4);
  entete.write("WAVEfmt ", 8);
  entete.writeUInt32LE(16, 16);
  entete.writeUInt16LE(1, 20);
  entete.writeUInt16LE(1, 22);
  entete.writeUInt32LE(FREQ, 24);
  entete.writeUInt32LE(FREQ * 2, 28);
  entete.writeUInt16LE(2, 32);
  entete.writeUInt16LE(16, 34);
  entete.write("data", 36);
  entete.writeUInt32LE(donnees.length, 40);
  return Buffer.concat([entete, donnees]);
}

interface Note {
  frequence: number;
  duree: number;
  volume?: number;
  forme?: "sinus" | "carre";
  debut?: number;
}

function son(notes: Note[], dureeTotale: number, decroissance = 6): Float32Array {
  const out = new Float32Array(Math.ceil(dureeTotale * FREQ));
  for (const n of notes) {
    const depart = Math.floor((n.debut ?? 0) * FREQ);
    const longueur = Math.floor(n.duree * FREQ);
    for (let i = 0; i < longueur && depart + i < out.length; i++) {
      const t = i / FREQ;
      const phase = Math.sin(2 * Math.PI * n.frequence * t);
      const onde = n.forme === "carre" ? Math.sign(phase) * 0.6 : phase;
      const attaque = Math.min(1, i / (0.003 * FREQ));
      const enveloppe = attaque * Math.exp((-decroissance * i) / longueur);
      out[depart + i] += onde * enveloppe * (n.volume ?? 0.6);
    }
  }
  return out;
}

export const sons: Record<string, Float32Array> = {
  tic: son([{ frequence: 880, duree: 0.12, volume: 0.45 }], 0.15),
  "tic-aigu": son([{ frequence: 1320, duree: 0.14, volume: 0.7 }], 0.2),
  buzzer: son(
    [
      { frequence: 165, duree: 1.1, volume: 0.7 },
      { frequence: 330, duree: 0.9, volume: 0.25 },
      { frequence: 495, duree: 0.5, volume: 0.1 },
    ],
    1.15,
    3.5,
  ),
  ding: son([{ frequence: 1175, duree: 0.6, volume: 0.5 }, { frequence: 1568, duree: 0.7, volume: 0.45, debut: 0.12 }], 0.9, 4),
};

if (process.argv[1]?.endsWith("sons.ts")) {
  await mkdir("assets/sons", { recursive: true });
  await writeFile("assets/sons/fin-bong.wav", wav(sons.buzzer));
  console.log("assets/sons/fin-bong.wav écrit");
}
