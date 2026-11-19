export type Audio = {
  fichier: string;
  duree: number;
}

export type QuestionVideo = {
  question: string;
  choix: string[];
  bonneReponse: number;
  explication: string;
  categorie: string;
  difficulte: number;
  image?: string;
  audioLecture: Audio;
  audioReponse: Audio;
}

export type DonneesVideo = {
  date: string;
  couleurs: Record<string, string>;
  audioIntro: Audio;
  audioOutro: Audio;
  questions: QuestionVideo[];
  dureeChrono: number;
  musique: { fichier: string; volume: number } | null;
}
