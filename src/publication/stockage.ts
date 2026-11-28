import { readFile, stat } from "node:fs/promises";
import type { SupabaseClient } from "@supabase/supabase-js";
import { reglages } from "../../config/reglages.js";

const TYPES: Record<string, string> = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", mp4: "video/mp4" };
const typeDe = (fichier: string) => TYPES[fichier.split(".").pop()!.toLowerCase()] ?? "application/octet-stream";

async function assurerBucket(supabase: SupabaseClient, nom: string, publique: boolean, options: { fileSizeLimit?: number; allowedMimeTypes?: string[] } = {}) {
  const { data, error } = await supabase.storage.getBucket(nom);
  if (data) {
    if (data.public !== publique) throw new Error(`Le bucket ${nom} devrait être ${publique ? "public" : "privé"} : à corriger dans Supabase`);
    return;
  }
  if (error && !/not found/i.test(error.message)) throw new Error(`Lecture du bucket ${nom} : ${error.message}`);
  const { error: e } = await supabase.storage.createBucket(nom, { public: publique, ...options });
  if (e && !/already exists/i.test(e.message)) throw new Error(`Création du bucket ${nom} : ${e.message}`);
}

async function deposer(supabase: SupabaseClient, bucket: string, chemin: string, fichierLocal: string) {
  const { error } = await supabase.storage.from(bucket).upload(chemin, await readFile(fichierLocal), { contentType: typeDe(chemin), upsert: true });
  if (error) throw new Error(`Dépôt de ${chemin} : ${error.message}`);
}

const LIMITE_OCTETS = 50 * 1024 * 1024;

// La vidéo reste privée : on ne la partage que par un lien signé à durée limitée.
export async function deposerVideo(supabase: SupabaseClient, date: string, fichierLocal: string) {
  const { bucketVideos, dureeLienSecondes } = reglages.publication;
  const taille = (await stat(fichierLocal)).size;
  if (taille > LIMITE_OCTETS) {
    throw new Error(`Vidéo de ${(taille / 1e6).toFixed(0)} Mo : au-delà des 50 Mo acceptés par Supabase gratuit (baisser reglages.video.debitVideo)`);
  }
  await assurerBucket(supabase, bucketVideos, false, { fileSizeLimit: LIMITE_OCTETS, allowedMimeTypes: ["video/mp4"] });
  const chemin = `${date}/quiz-actu-${date}.mp4`;
  await deposer(supabase, bucketVideos, chemin, fichierLocal);
  const { data, error } = await supabase.storage.from(bucketVideos).createSignedUrl(chemin, dureeLienSecondes, { download: true });
  if (error || !data) throw new Error(`Lien signé : ${error?.message}`);
  return { chemin, lien: data.signedUrl };
}

// Les images sont publiques : le site les affiche directement.
export async function deposerImage(supabase: SupabaseClient, date: string, nom: string, fichierLocal: string) {
  const { bucketImages } = reglages.publication;
  await assurerBucket(supabase, bucketImages, true);
  const chemin = `${date}/${nom}`;
  await deposer(supabase, bucketImages, chemin, fichierLocal);
  return `${supabase.storage.from(bucketImages).getPublicUrl(chemin).data.publicUrl}?v=${Date.now()}`;
}

export function dossiersAPurger(dossiers: string[], maintenant: Date, jours: number): string[] {
  const limite = new Date(maintenant.getTime() - jours * 86400_000).toISOString().slice(0, 10);
  return dossiers.filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d) && d < limite);
}

export async function purgerVideos(supabase: SupabaseClient, maintenant = new Date()) {
  const { bucketVideos, joursConservationVideos } = reglages.publication;
  const { data, error } = await supabase.storage.from(bucketVideos).list("", { limit: 1000 });
  if (error) throw new Error(`Liste des vidéos : ${error.message}`);
  const vieux = dossiersAPurger((data ?? []).map((x) => x.name), maintenant, joursConservationVideos);
  for (const dossier of vieux) {
    const { data: fichiers } = await supabase.storage.from(bucketVideos).list(dossier);
    const chemins = (fichiers ?? []).map((f) => `${dossier}/${f.name}`);
    if (chemins.length) {
      const { error: e } = await supabase.storage.from(bucketVideos).remove(chemins);
      if (e) throw new Error(`Purge de ${dossier} : ${e.message}`);
    }
  }
  return vieux;
}

// « 08:00 » à Paris le jour `date`, en instant UTC (gère l'heure d'été).
export function heureDeParis(date: string, heure: string): Date {
  const approx = new Date(`${date}T${heure}:00Z`);
  const decalage = new Intl.DateTimeFormat("en-US", { timeZone: "Europe/Paris", timeZoneName: "longOffset" })
    .formatToParts(approx)
    .find((p) => p.type === "timeZoneName")!.value;
  const m = decalage.match(/GMT([+-])(\d{2}):(\d{2})/);
  const minutes = m ? (m[1] === "+" ? 1 : -1) * (Number(m[2]) * 60 + Number(m[3])) : 0;
  return new Date(approx.getTime() - minutes * 60_000);
}
