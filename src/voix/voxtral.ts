import { mkdir, readFile, writeFile } from "node:fs/promises";
import { reglages } from "../../config/reglages.js";

const base = "https://api.mistral.ai/v1";
const entetes = () => ({
  Authorization: "Bearer " + (process.env.MISTRAL_API_KEY ?? "").trim(),
  "Content-Type": "application/json",
});

export async function creerVoix(nom: string, fichier: string): Promise<string> {
  const audio = (await readFile(fichier)).toString("base64");
  const r = await fetch(`${base}/audio/voices`, {
    method: "POST",
    headers: entetes(),
    body: JSON.stringify({ name: nom, sample_audio: audio, sample_filename: fichier.split(/[\\/]/).pop(), languages: ["fr"], gender: "male" }),
  });
  if (!r.ok) throw new Error(`Création de la voix : HTTP ${r.status} ${await r.text()}`);
  return (await r.json()).id;
}

export async function synthetiser(texte: string, voixId: string): Promise<Buffer> {
  const r = await fetch(`${base}/audio/speech`, {
    method: "POST",
    headers: entetes(),
    body: JSON.stringify({ model: reglages.mistral.modeleVoix, input: texte, voice_id: voixId, response_format: "wav" }),
  });
  if (!r.ok) throw new Error(`Synthèse : HTTP ${r.status} ${await r.text()}`);
  return Buffer.from((await r.json()).audio_data, "base64");
}

export const phrases = [
  "Question trois sur dix. Quel pays accueillera la prochaine Coupe du monde de rugby ?",
  "Réponse B ! L'Australie. Bravo si tu l'avais trouvé.",
  "Le gouvernement a annoncé une hausse de deux virgule cinq pour cent du salaire minimum. Combien cela représente-t-il en euros par mois ?",
  "Attention, celle-là était piégeuse. La bonne réponse, c'est la S-N-C-F.",
  "Dix questions sur l'actu d'aujourd'hui. Tu fais combien ? C'est parti !",
];

if (process.argv[1]?.endsWith("voxtral.ts")) {
  const fichier = process.argv[2];
  if (!fichier) throw new Error("Usage : tsx src/voix/voxtral.ts <echantillon.mp3>");
  const voixId = process.argv[3] ?? (await creerVoix("noe-test", fichier));
  console.log("voix :", voixId);
  await mkdir("sorties/test-voix", { recursive: true });
  for (const [i, texte] of phrases.entries()) {
    const wav = await synthetiser(texte, voixId);
    await writeFile(`sorties/test-voix/phrase-${i + 1}.wav`, wav);
    console.log(`phrase ${i + 1} : ${Math.round(wav.length / 1024)} Ko`);
  }
}
