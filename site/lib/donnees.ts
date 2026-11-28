import "server-only";
import { createClient } from "@supabase/supabase-js";

export interface QuestionSite {
  position: number;
  texte: string;
  choix: string[];
  bonneReponse: number;
  explication: string;
  categorie: string;
  image: string | null;
  creditImage: string | null;
  sourceUrl: string | null;
}

export interface QuizSite {
  date: string;
  questions: QuestionSite[];
}

const DATE = /^\d{4}-\d{2}-\d{2}$/;

function client() {
  const url = process.env.SUPABASE_URL;
  const cle = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !cle) throw new Error("SUPABASE_URL ou SUPABASE_SERVICE_ROLE_KEY manquante côté serveur");
  return createClient(url, cle, { auth: { persistSession: false } });
}

// Uniquement pour le développement local : afficher aussi les quiz pas encore publiés.
const avecNonPublies = () => process.env.NODE_ENV !== "production" && process.env.SITE_APERCU_NON_PUBLIES === "1";

const estPubliee = (q: { publie_le: string | null }) => avecNonPublies() || (!!q.publie_le && new Date(q.publie_le) <= new Date());

// Développement local sans base : joue un quiz.json du pipeline (SITE_EXEMPLE=chemin vers le quiz.json).
const avecExemple = () => process.env.NODE_ENV !== "production" && !!process.env.SITE_EXEMPLE;

async function quizExemple(): Promise<QuizSite> {
  const { readFile } = await import("node:fs/promises");
  const quiz = JSON.parse(await readFile(process.env.SITE_EXEMPLE!, "utf8"));
  return {
    date: quiz.date,
    questions: (quiz.questions as Record<string, unknown>[]).map((q, i) => ({
      position: i + 1,
      texte: q.question as string,
      choix: q.choix as string[],
      bonneReponse: q.bonneReponse as number,
      explication: (q.explication as string) ?? "",
      categorie: (q.categorie as string) ?? "france",
      image: null,
      creditImage: null,
      sourceUrl: (q.sourceUrl as string | undefined) ?? null,
    })),
  };
}

// Seules les images hébergées (URL) sont affichées ; un chemin local du pipeline ne sert à rien au navigateur.
const imageAffichable = (image: unknown) => (typeof image === "string" && /^https:\/\//.test(image) ? image : null);

export async function listerQuiz(): Promise<string[]> {
  if (avecExemple()) return [(await quizExemple()).date];
  const { data, error } = await client()
    .from("videos")
    .select("date, questions(publie_le)")
    .order("date", { ascending: false })
    .limit(400);
  if (error) throw new Error(`Lecture des quiz : ${error.message}`);
  return (data ?? [])
    .filter((v) => (v.questions as { publie_le: string | null }[]).some(estPubliee))
    .map((v) => v.date as string);
}

export async function chargerQuiz(date: string): Promise<QuizSite | null> {
  if (!DATE.test(date)) return null;
  if (avecExemple()) {
    const exemple = await quizExemple();
    return exemple.date === date ? exemple : null;
  }
  const { data, error } = await client()
    .from("videos")
    .select("date, questions(*)")
    .eq("date", date)
    .maybeSingle();
  if (error) throw new Error(`Lecture du quiz du ${date} : ${error.message}`);
  if (!data) return null;
  const lignes = (data.questions as Record<string, unknown>[])
    .filter((q) => estPubliee(q as { publie_le: string | null }))
    .sort((a, b) => (a.position as number) - (b.position as number));
  if (!lignes.length) return null;
  return {
    date,
    questions: lignes.map((q) => ({
      position: q.position as number,
      texte: q.texte as string,
      choix: q.choix as string[],
      bonneReponse: q.bonne_reponse as number,
      explication: (q.explication as string | null) ?? "",
      categorie: (q.categorie as string | null) ?? "france",
      image: imageAffichable(q.image),
      creditImage: (q.credit_image as string | null | undefined) ?? null,
      sourceUrl: typeof q.source_url === "string" && /^https?:\/\//.test(q.source_url) ? q.source_url : null,
    })),
  };
}

export async function chargerQuestionsDeck(cartes: { date: string; position: number }[]): Promise<QuestionSite[]> {
  const datesUniques = Array.from(new Set(cartes.map((c) => c.date).filter((d) => DATE.test(d))));
  if (!datesUniques.length) return [];
  const parCle = new Map<string, QuestionSite>();
  const quizs = await Promise.all(datesUniques.map((d) => chargerQuiz(d)));
  for (const quiz of quizs) {
    if (!quiz) continue;
    for (const q of quiz.questions) {
      parCle.set(`${quiz.date}-${q.position}`, q);
    }
  }
  const resultat: QuestionSite[] = [];
  for (const c of cartes) {
    const q = parCle.get(`${c.date}-${c.position}`);
    if (q) resultat.push({ ...q, position: resultat.length + 1 });
  }
  return resultat;
}
