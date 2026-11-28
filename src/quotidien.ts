import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { dossierDuJour } from "./collecte/articles.js";
import { envoyerDiscord } from "./publication/discord.js";
import { clientSupabase } from "./lib/supabase.js";

// Une étape faite (journal `etapes.json` ou fichier de sortie présent) est sautée : on reprend là où ça a planté.
interface Etape {
  nom: string;
  script: string;
  sortie?: string;
  toujours?: boolean;
}

export const ETAPES: Etape[] = [
  { nom: "collecter", script: "src/collecte/collecter.ts", sortie: "articles.json" },
  { nom: "regrouper", script: "src/quiz/regrouper.ts" },
  { nom: "generer", script: "src/quiz/generer.ts", sortie: "quiz.json" },
  { nom: "images", script: "src/visuels/images-quiz.ts", sortie: "images.json" },
  { nom: "audio", script: "src/voix/audio-quiz.ts" },
  { nom: "preparer", script: "src/video/preparer.ts", toujours: true },
  { nom: "rendre", script: "src/video/rendre.ts", sortie: "video.mp4" },
  { nom: "publier", script: "src/publication/publier.ts" },
];

export function etapesARefaire(faites: string[], sortiesPresentes: (chemin: string) => boolean, depuis?: string): Etape[] {
  const indexDepuis = depuis ? ETAPES.findIndex((e) => e.nom === depuis) : -1;
  if (depuis && indexDepuis < 0) throw new Error(`Étape inconnue : ${depuis} (${ETAPES.map((e) => e.nom).join(", ")})`);
  return ETAPES.filter((e, i) => {
    if (indexDepuis >= 0) return i >= indexDepuis;
    if (e.toujours) return true;
    return !faites.includes(e.nom) && !(e.sortie && sortiesPresentes(e.sortie));
  });
}

const VARIABLES = ["MISTRAL_API_KEY", "MISTRAL_VOIX_ID", "SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "DISCORD_BOT_TOKEN", "DISCORD_SALON_ID"];

export const dateDeParis = (instant = new Date()) =>
  new Intl.DateTimeFormat("fr-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit" }).format(instant);

async function principal() {
  const manquantes = VARIABLES.filter((v) => !process.env[v]);
  if (manquantes.length) throw new Error(`Variables d'environnement manquantes : ${manquantes.join(", ")}`);
  process.env.QUIZ_DATE ??= dateDeParis();

  // Quiz déjà envoyé (relance manuelle sur GitHub Actions) : on ne refait rien, ni appels Mistral ni second message.
  const { data: video } = await clientSupabase().from("videos").select("statut").eq("date", process.env.QUIZ_DATE).maybeSingle();
  if (video && video.statut !== "generee") {
    console.log(`Quiz du ${process.env.QUIZ_DATE} déjà « ${video.statut} » : rien à faire.`);
    return;
  }

  const dossier = dossierDuJour();
  await mkdir(dossier, { recursive: true });
  const journal = join(dossier, "etapes.json");
  const faites: string[] = await readFile(journal, "utf8").then((t) => JSON.parse(t).faites, () => []);
  const depuis = process.argv.find((a) => a.startsWith("--depuis="))?.split("=")[1];
  const aFaire = etapesARefaire(faites, (s) => existsSync(join(dossier, s)), depuis);

  for (const etape of aFaire) {
    const debut = Date.now();
    console.log(`\n=== ${etape.nom} ===`);
    const r = spawnSync("npx", ["tsx", etape.script], { stdio: "inherit", shell: process.platform === "win32", env: process.env });
    if (r.status !== 0) {
      const message = `❌ Quiz Actu : l'étape « ${etape.nom} » a échoué (${dossier}). Relancer avec \`npm run quotidien\` pour reprendre.`;
      console.error(message);
      await envoyerDiscord(message).catch((e) => console.error(`Alerte Discord impossible : ${(e as Error).message}`));
      process.exit(1);
    }
    if (!faites.includes(etape.nom)) faites.push(etape.nom);
    await writeFile(journal, JSON.stringify({ faites }, null, 2));
    console.log(`=== ${etape.nom} : ok (${Math.round((Date.now() - debut) / 1000)} s) ===`);
  }
  console.log("\nQuiz du jour terminé.");
}

if (process.argv[1]?.endsWith("quotidien.ts")) await principal();
