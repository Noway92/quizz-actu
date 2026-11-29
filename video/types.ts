export type Audio = {
  fichier: string;
  duree: number;
  volumes?: number[];
}

// Ouverture du bec à l'image `frame` d'un audio commencé à `debut` (undefined hors de l'audio).
export const ouvertureBec = (audio: Audio, debut: number, frame: number) => {
  const i = frame - debut;
  return audio.volumes && i >= 0 && i < audio.volumes.length ? audio.volumes[i] : undefined;
};

export type QuestionVideo = {
  question: string;
  choix: string[];
  bonneReponse: number;
  explication: string;
  categorie: string;
  difficulte: number;
  image?: string;
  accessoires?: string[];
  funFact?: string;
  audioLecture: Audio;
  audioReponse: Audio;
  audioReporter?: Audio;
}

export type DonneesVideo = {
  date: string;
  accroche?: string;
  editionSpeciale?: boolean;
  couleurs: Record<string, string>;
  audioIntro: Audio;
  audioOutro: Audio;
  questions: QuestionVideo[];
  dureeChrono: number;
  musique: { fichier: string; volume: number; volumeParole?: number } | null;
}
