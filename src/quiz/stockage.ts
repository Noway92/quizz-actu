import { reglages } from "../../config/reglages.js";
import { clientSupabase } from "../lib/supabase.js";
import type { Candidat, ArticleSujet } from "./selection.js";
import type { Question } from "./schema.js";

export interface QuestionPassee {
  texte: string;
  sujetTitre: string;
}

// Questions déjà posées dans les derniers jours (hors quiz de `date`, pour qu'une regénération ne se compare pas à elle-même).
export async function chargerQuestionsRecentes(date: string, jours = reglages.quiz.joursSansRepetition): Promise<QuestionPassee[]> {
  const depuis = new Date(Date.parse(date) - jours * 86400_000).toISOString().slice(0, 10);
  const { data, error } = await clientSupabase()
    .from("questions")
    .select("texte, sujets(titre)")
    .gte("date_utilisation", depuis)
    .lt("date_utilisation", date)
    .limit(1000);
  if (error) throw new Error(`Lecture des questions récentes : ${error.message}`);
  return (data ?? []).map((q) => {
    const sujet = q.sujets as unknown as { titre: string } | { titre: string }[] | null;
    return { texte: q.texte as string, sujetTitre: (Array.isArray(sujet) ? sujet[0]?.titre : sujet?.titre) ?? "" };
  });
}

export async function chargerCandidats(): Promise<Candidat[]> {
  const depuis = new Date(Date.now() - 4 * 86400_000).toISOString();
  // Priorité aux sujets multi-sources puis aux plus récents pour ne jamais tronquer les actus du jour au plafond de 1000 lignes.
  const { data, error } = await clientSupabase()
    .from("sujets")
    .select("id, cle, titre, categorie, nombre_sources, derniere_utilisation, articles(source, titre, chapo, url, collecte_le)")
    .gte("premiere_apparition", depuis)
    .order("nombre_sources", { ascending: false })
    .order("premiere_apparition", { ascending: false })
    .limit(1000);
  if (error) throw new Error(`Lecture des sujets : ${error.message}`);
  return (data ?? []).map((s) => ({
    id: s.id as number,
    cle: s.cle as string,
    titre: s.titre as string,
    categorie: (s.categorie as string | null) ?? "france",
    nombreSources: s.nombre_sources as number,
    derniereUtilisation: s.derniere_utilisation as string | null,
    articles: ((s.articles ?? []) as Record<string, string>[]).map(
      (a): ArticleSujet => ({ source: a.source, titre: a.titre, chapo: a.chapo, url: a.url, collecteLe: a.collecte_le }),
    ),
  }));
}

export interface QuestionFinale extends Question {
  sujetId: number;
  sujetTitre: string;
  sourceUrl: string;
  sources: { source: string; url: string }[];
}

export async function enregistrerQuiz(date: string, questions: QuestionFinale[]) {
  const supabase = clientSupabase();
  const { data: video, error: e1 } = await supabase.from("videos").upsert({ date }, { onConflict: "date" }).select("id, statut").single();
  if (e1) throw new Error(`Écriture de la vidéo : ${e1.message}`);
  if (video.statut !== "generee") throw new Error(`Le quiz du ${date} est déjà « ${video.statut} » : on ne l'écrase pas`);

  const { error: e2 } = await supabase.from("questions").delete().eq("video_id", video.id);
  if (e2) throw new Error(`Nettoyage des questions : ${e2.message}`);

  const lignes = questions.map((q, i) => ({
    video_id: video.id,
    sujet_id: q.sujetId,
    position: i + 1,
    texte: q.question,
    choix: q.choix,
    bonne_reponse: q.bonneReponse,
    explication: q.explication,
    citation: q.citation,
    categorie: q.categorie,
    difficulte: q.difficulte,
    source_url: q.sourceUrl,
    date_utilisation: date,
  }));
  const { error: e3 } = await supabase.from("questions").insert(lignes);
  if (e3) throw new Error(`Écriture des questions : ${e3.message}`);

  const { error: e4 } = await supabase.from("sujets").update({ derniere_utilisation: date }).in("id", questions.map((q) => q.sujetId));
  if (e4) throw new Error(`Marquage des sujets : ${e4.message}`);
}
