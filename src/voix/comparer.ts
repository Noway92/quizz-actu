import { mkdir, readFile, writeFile } from "node:fs/promises";
import { creerVoix } from "./voxtral.js";

const dossier = "sorties/test-voix2";
await mkdir(dossier, { recursive: true });

async function parler(voixId: string, texte: string, extra: Record<string, unknown> = {}) {
  const r = await fetch("https://api.mistral.ai/v1/audio/speech", {
    method: "POST",
    headers: { Authorization: "Bearer " + (process.env.MISTRAL_API_KEY ?? "").trim(), "Content-Type": "application/json" },
    body: JSON.stringify({ model: "voxtral-mini-tts-3-0", input: texte, voice_id: voixId, response_format: "wav", ...extra }),
  });
  if (!r.ok) throw new Error(`HTTP ${r.status} ${await r.text()}`);
  return Buffer.from((await r.json()).audio_data, "base64");
}

const voixA = process.env.MISTRAL_VOIX_ID!;
const voixC = await creerVoix("noe-test-long", `${dossier}/echantillon-long.mp3`);
const q = "Question trois sur dix. Quel pays accueillera la prochaine Coupe du monde de rugby ?";
const essais: [string, string, string, Record<string, unknown>][] = [
  ["A-neutre", voixA, q, {}],
  ["A-excited", voixA, `[emotion=excited]${q}`, {}],
  ["A-excited-expr2", voixA, `[emotion=excited]${q}`, { expressiveness: 2 }],
  ["C-neutre", voixC, q, {}],
  ["C-excited", voixC, `[emotion=excited]${q}`, {}],
  ["C-reponse", voixC, "[emotion=excited]Réponse B ! [emotion=proud]L'Australie. Bravo si tu l'avais trouvé !", {}],
];
for (const [nom, voix, texte, extra] of essais) {
  try {
    await writeFile(`${dossier}/${nom}.wav`, await parler(voix, texte, extra));
    console.log("OK", nom);
  } catch (e) {
    console.log("KO", nom, (e as Error).message.slice(0, 200));
  }
}
console.log("voix longue :", voixC);
