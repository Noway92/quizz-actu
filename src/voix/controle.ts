import { readFile } from "node:fs/promises";
import { reglages } from "../../config/reglages.js";
import { textePourComparaison } from "./texte-oral.js";

export async function transcrire(fichier: string): Promise<string> {
  const form = new FormData();
  form.append("model", reglages.mistral.modeleTranscription);
  form.append("language", "fr");
  form.append("file", new Blob([await readFile(fichier)]), fichier.split(/[\\/]/).pop());
  const r = await fetch("https://api.mistral.ai/v1/audio/transcriptions", {
    method: "POST",
    headers: { Authorization: "Bearer " + (process.env.MISTRAL_API_KEY ?? "").trim() },
    body: form,
  });
  if (!r.ok) throw new Error(`Transcription : HTTP ${r.status} ${await r.text()}`);
  return (await r.json()).text;
}

const mots = (t: string) =>
  t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, " ").trim().split(" ").filter(Boolean);

const distance = (a: string, b: string) => {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...new Array<number>(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
};

// Deux mots comptent comme identiques s'ils ne diffèrent que d'une graphie proche (noms propres mal transcrits : Jo / Joe).
const memeMot = (a: string, b: string) => a === b || (Math.abs(a.length - b.length) <= 1 && Math.min(a.length, b.length) >= 2 && (a.startsWith(b) || b.startsWith(a))) || (Math.min(a.length, b.length) > 3 && 1 - distance(a, b) / Math.max(a.length, b.length) >= 0.7);

// Part des mots attendus retrouvés dans l'ordre (plus longue sous-séquence commune).
export function fidelite(attendu: string, transcrit: string): number {
  const a = mots(textePourComparaison(attendu));
  const b = mots(textePourComparaison(transcrit));
  const lcs = Array.from({ length: a.length + 1 }, () => new Array<number>(b.length + 1).fill(0));
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      lcs[i][j] = memeMot(a[i - 1], b[j - 1]) ? lcs[i - 1][j - 1] + 1 : Math.max(lcs[i - 1][j], lcs[i][j - 1]);
  return a.length ? lcs[a.length][b.length] / a.length : 1;
}

if (process.argv[1]?.endsWith("controle.ts")) {
  const { phrases } = await import("./voxtral.js");
  for (const [i, texte] of phrases.entries()) {
    const t = await transcrire(`sorties/test-voix/phrase-${i + 1}.wav`);
    console.log(`phrase ${i + 1} : fidélité ${(fidelite(texte, t) * 100).toFixed(0)} %\n  attendu  : ${texte}\n  entendu  : ${t}`);
  }
}
