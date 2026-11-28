import { readFile, stat, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { reglages } from "../../config/reglages.js";
import { dossierDuJour } from "../collecte/articles.js";
import { clientSupabase } from "../lib/supabase.js";
import type { ImageQuestion } from "../visuels/images-quiz.js";
import { envoyerDiscord } from "./discord.js";
import { construireLegende, dateLongue, type QuestionLegende } from "./legende.js";
import { deposerImage, deposerVideo, heureDeParis, purgerVideos } from "./stockage.js";

const forcer = process.argv.includes("--forcer");
if (!process.env.DISCORD_BOT_TOKEN || !process.env.DISCORD_SALON_ID) throw new Error("DISCORD_BOT_TOKEN et DISCORD_SALON_ID sont requis pour publier");
const dossier = dossierDuJour();
const quiz: { date: string; questions: QuestionLegende[] } = JSON.parse(await readFile(join(dossier, "quiz.json"), "utf8"));
const images: (ImageQuestion | null)[] = await readFile(join(dossier, "images.json"), "utf8").then(JSON.parse, (e: NodeJS.ErrnoException) => {
  if (e.code === "ENOENT") return [];
  throw e;
});
const fichierVideo = join(dossier, "video.mp4");
const supabase = clientSupabase();

const { data: video, error: e1 } = await supabase.from("videos").select("id, statut").eq("date", quiz.date).single();
if (e1 || !video) throw new Error(`Quiz du ${quiz.date} absent de la base : ${e1?.message}`);
if (video.statut !== "generee" && !forcer) {
  console.log(`Quiz du ${quiz.date} déjà « ${video.statut} » : rien à envoyer (--forcer pour renvoyer).`);
  process.exit(0);
}

for (const [i, image] of images.entries()) {
  if (!image) continue;
  const url = await deposerImage(supabase, quiz.date, image.fichier.split("/").pop()!, join(dossier, image.fichier));
  const cible = supabase.from("questions").update({ image: url, credit_image: image.credit }).eq("video_id", video.id).eq("position", i + 1);
  const { error } = await cible;
  if (error && /credit_image/.test(error.message)) {
    console.warn("Colonne questions.credit_image absente (voir supabase/schema.sql) : crédit non enregistré pour le site");
    const { error: e } = await supabase.from("questions").update({ image: url }).eq("video_id", video.id).eq("position", i + 1);
    if (e) throw new Error(`Image de la question ${i + 1} : ${e.message}`);
  } else if (error) throw new Error(`Image de la question ${i + 1} : ${error.message}`);
}
console.log(`Images déposées : ${images.filter(Boolean).length}`);

const { chemin, lien } = await deposerVideo(supabase, quiz.date, fichierVideo);
const taille = (await stat(fichierVideo)).size / 1e6;
console.log(`Vidéo déposée : ${chemin} (${taille.toFixed(1)} Mo)`);

const legende = construireLegende(quiz.date, quiz.questions, images.map((im) => im?.credit), process.env.ADRESSE_SITE);
await writeFile(join(dossier, "legende.txt"), legende);

const miseEnLigne = new Date(Math.max(Date.now(), heureDeParis(quiz.date, reglages.publication.heureMiseEnLigne).getTime()));
const { error: e2 } = await supabase.from("questions").update({ publie_le: miseEnLigne.toISOString() }).eq("video_id", video.id);
if (e2) throw new Error(`Heure de mise en ligne : ${e2.message}`);

// Réservation avant l'envoi : une relance qui arrive en même temps ou après ne renverra pas le message.
const reservation = supabase.from("videos").update({ chemin, legende, statut: "envoyee" }).eq("id", video.id);
const { data: reserve, error: e3 } = await (forcer ? reservation : reservation.eq("statut", "generee")).select("id");
if (e3) throw new Error(`Statut de la vidéo : ${e3.message}`);
if (!reserve?.length) {
  console.log("Une autre exécution a déjà envoyé ce quiz : rien à faire.");
  process.exit(0);
}

const jours = Math.round(reglages.publication.dureeLienSecondes / 86400);
try {
  await envoyerDiscord(
    [
      `🎬 **Quiz Actu du ${dateLongue(quiz.date)}** prêt (${taille.toFixed(1)} Mo).`,
      `Télécharger la vidéo (lien valable ${jours} jours) : ${lien}`,
      `Sur le site à partir de ${reglages.publication.heureMiseEnLigne}. Penser à activer l'étiquette « contenu généré par IA » sur TikTok.`,
      "Légende à copier dans le message suivant 👇",
    ].join("\n"),
  );
} catch (e) {
  await supabase.from("videos").update({ statut: video.statut }).eq("id", video.id);
  throw e;
}
try {
  await envoyerDiscord(legende);
} catch (e) {
  // Le lien est parti : on ne revient pas en arrière (pas de doublon), la légende reste dans legende.txt et en base.
  console.warn(`Légende non envoyée sur Discord : ${(e as Error).message}`);
}
console.log("Envoyé sur Discord, statut « envoyee »");

try {
  const purges = await purgerVideos(supabase);
  if (purges.length) console.log(`Vidéos purgées : ${purges.join(", ")}`);
} catch (e) {
  console.warn(`Purge des anciennes vidéos impossible : ${(e as Error).message}`);
}
