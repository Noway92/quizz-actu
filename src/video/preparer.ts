import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { reglages } from "../../config/reglages.js";
import { dossierDuJour } from "../collecte/articles.js";
import { resoudreAccroche } from "../quiz/accroche.js";
import type { DonneesVideo } from "../../video/types.js";
import type { PlanAudio } from "../voix/audio-quiz.js";
import { FPS } from "../../video/minutage.js";
import { volumesDuFichier } from "./volume.js";

export const DOSSIER_PUBLIC = "video/public";

export async function preparerVideo(dossier = dossierDuJour()): Promise<DonneesVideo> {
  const quiz = JSON.parse(await readFile(join(dossier, "quiz.json"), "utf8"));
  const plan: PlanAudio = JSON.parse(await readFile(join(dossier, "audio", "plan.json"), "utf8"));

  const images: ({ fichier: string } | null)[] = await readFile(join(dossier, "images.json"), "utf8").then(JSON.parse, () => []);

  await rm(DOSSIER_PUBLIC, { recursive: true, force: true });
  await mkdir(DOSSIER_PUBLIC, { recursive: true });
  await cp("assets/sons", join(DOSSIER_PUBLIC, "sons"), { recursive: true, filter: (s) => !s.includes("fin-candidats") && !s.endsWith(".md") });
  await cp("assets/polices", join(DOSSIER_PUBLIC, "polices"), { recursive: true });
  await cp("assets/mascotte", join(DOSSIER_PUBLIC, "mascotte"), { recursive: true });
  await cp("assets/musique", join(DOSSIER_PUBLIC, "musique"), { recursive: true });
  await cp(join(dossier, "images"), join(DOSSIER_PUBLIC, "images"), { recursive: true }).catch(() => undefined);
  await cp(join(dossier, "audio"), join(DOSSIER_PUBLIC, "audio"), { recursive: true, filter: (s) => !s.endsWith("plan.json") });

  const audio = (a: { fichier: string; duree: number }) => ({
    fichier: `audio/${a.fichier}`,
    duree: a.duree,
    volumes: volumesDuFichier(join(dossier, "audio", a.fichier), FPS),
  });
  const donnees: DonneesVideo = {
    date: quiz.date,
    accroche: resoudreAccroche(quiz.accroche, quiz.date),
    editionSpeciale: Boolean(quiz.editionSpeciale),
    couleurs: { ...reglages.couleurs },
    dureeChrono: reglages.dureeChronoSecondes,
    musique: reglages.video.musique.activee ? { fichier: reglages.video.musique.fichier, volume: reglages.video.musique.volume, volumeParole: reglages.video.musique.volumeParole } : null,
    audioIntro: audio(plan.intro),
    audioOutro: audio(plan.outro),
    questions: quiz.questions.map((q: Record<string, unknown>, i: number) => ({
      question: q.question,
      choix: q.choix,
      bonneReponse: q.bonneReponse,
      explication: q.explication,
      categorie: q.categorie,
      difficulte: q.difficulte,
      image: images[i]?.fichier,
      accessoires: Array.isArray(q.accessoires) ? q.accessoires : undefined,
      funFact: typeof q.funFact === "string" ? q.funFact : undefined,
      audioLecture: audio(plan.questions[i].lecture),
      audioReponse: audio(plan.questions[i].reponse),
      audioReporter: plan.questions[i].reporter ? audio(plan.questions[i].reporter!) : undefined,
    })) as DonneesVideo["questions"],
  };
  await writeFile(join(DOSSIER_PUBLIC, "donnees.json"), JSON.stringify(donnees, null, 2));
  return donnees;
}

if (process.argv[1]?.endsWith("preparer.ts")) {
  const d = await preparerVideo();
  console.log(`Préparé : ${d.questions.length} questions dans ${DOSSIER_PUBLIC}/`);
}
