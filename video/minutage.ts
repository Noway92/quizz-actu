import type { DonneesVideo } from "./types";

export const FPS = 30;
export const LARGEUR = 1080;
export const HAUTEUR = 1920;

export const PAUSE_AVANT_VOIX = 0.15;
export const PAUSE_APRES_LECTURE = 0.2;
export const INTERVALLE_CHOIX = 0.32;
export const DELAI_APRES_CHOIX = 0.2;
export const REVELATION_MIN = 3.2;

const f = (secondes: number) => Math.round(secondes * FPS);

export interface MinutageQuestion {
  debut: number;
  duree: number;
  debutVoix: number;
  debutChoix: number[];
  debutChrono: number;
  debutRevelation: number;
  debutVoixReponse: number;
  debutVoixReporter?: number;
}

export interface Minutage {
  intro: { debut: number; duree: number };
  questions: MinutageQuestion[];
  outro: { debut: number; duree: number };
  total: number;
}

export function calculerMinutage(d: DonneesVideo): Minutage {
  const dureeIntro = f(Math.max(2.6, d.audioIntro.duree + 0.4));
  let curseur = dureeIntro;

  const questions = d.questions.map((q) => {
    const lecture = PAUSE_AVANT_VOIX + q.audioLecture.duree + PAUSE_APRES_LECTURE;
    const debutChoix = q.choix.map((_, i) => f(lecture + i * INTERVALLE_CHOIX));
    const debutChrono = f(lecture + (q.choix.length - 1) * INTERVALLE_CHOIX + INTERVALLE_CHOIX + DELAI_APRES_CHOIX);
    const debutRevelation = debutChrono + f(d.dureeChrono);
    const debutVoixReponse = debutRevelation + f(0.12);
    const dureeReponse = q.audioReponse.duree;
    const debutVoixReporter = q.audioReporter ? debutVoixReponse + f(dureeReponse + 0.15) : undefined;
    const dureeParoleRevelation = dureeReponse + (q.audioReporter ? 0.15 + q.audioReporter.duree : 0);
    const duree = debutRevelation + f(Math.max(dureeParoleRevelation + 0.7, REVELATION_MIN));
    const m: MinutageQuestion = {
      debut: curseur,
      duree,
      debutVoix: f(PAUSE_AVANT_VOIX),
      debutChoix,
      debutChrono,
      debutRevelation,
      debutVoixReponse,
      ...(debutVoixReporter !== undefined ? { debutVoixReporter } : {}),
    };
    curseur += duree;
    return m;
  });

  const dureeOutro = f(Math.max(4.5, d.audioOutro.duree + 0.6));
  return { intro: { debut: 0, duree: dureeIntro }, questions, outro: { debut: curseur, duree: dureeOutro }, total: curseur + dureeOutro };
}

// Nombre de dernières secondes « critiques » (tic aigu, tremblement, mascotte stressée) : 3 sur un chrono long, 2 sur un chrono de 3 s.
export const secondesCritiques = (dureeChrono: number) => (dureeChrono <= 3 ? 2 : 3);

// 0 au début du chrono, 1 à la fin : sert à passer du vert à l'orange puis au rouge.
export const progressionChrono = (secondeEcoulee: number, dureeChrono: number) =>
  dureeChrono <= 1 ? 1 : Math.min(1, Math.max(0, secondeEcoulee / (dureeChrono - 1)));

// Volume de la musique avec ducking doux pendant la voix + fondu entrée/sortie.
export function volumeMusique(frame: number, m: Minutage, d: DonneesVideo): number {
  if (!d.musique) return 0;
  const base = d.musique.volume;
  const parole = d.musique.volumeParole ?? base;

  const plagesVoix: [number, number][] = [
    [m.intro.debut, m.intro.debut + f(d.audioIntro.duree)],
    ...m.questions.flatMap((q, i): [number, number][] => {
      const plages: [number, number][] = [
        [q.debut + q.debutVoix, q.debut + q.debutVoix + f(d.questions[i].audioLecture.duree)],
        [q.debut + q.debutVoixReponse, q.debut + q.debutVoixReponse + f(d.questions[i].audioReponse.duree)],
      ];
      if (q.debutVoixReporter !== undefined && d.questions[i].audioReporter) {
        plages.push([q.debut + q.debutVoixReporter, q.debut + q.debutVoixReporter + f(d.questions[i].audioReporter!.duree)]);
      }
      return plages;
    }),
    [m.outro.debut, m.outro.debut + f(d.audioOutro.duree)],
  ];

  // Montée en tension sur Q8–Q10 : présence musicale légèrement renforcée hors parole.
  const debutExpert = m.questions[7]?.debut;
  const enNiveauExpert = debutExpert !== undefined && frame >= debutExpert && frame < m.outro.debut;
  const baseAjustee = enNiveauExpert ? base * 1.25 : base;

  const transition = Math.round(0.25 * FPS);
  let facteurParole = 0;
  for (const [debut, fin] of plagesVoix) {
    if (frame >= debut && frame <= fin) {
      facteurParole = 1;
      break;
    }
    if (frame >= debut - transition && frame < debut) {
      facteurParole = Math.max(facteurParole, (frame - (debut - transition)) / transition);
    } else if (frame > fin && frame <= fin + transition) {
      facteurParole = Math.max(facteurParole, (fin + transition - frame) / transition);
    }
  }

  let vol = baseAjustee + (parole - baseAjustee) * facteurParole;
  const fonduEntree = Math.round(0.5 * FPS);
  const fonduSortie = Math.round(1 * FPS);
  if (frame < fonduEntree) vol *= Math.max(0, frame / fonduEntree);
  if (frame > m.total - fonduSortie) vol *= Math.max(0, (m.total - frame) / fonduSortie);
  return vol;
}
