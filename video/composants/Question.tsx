import { Audio, Sequence, staticFile, useVideoConfig } from "remotion";
import { MARGE_GAUCHE, LARGEUR_UTILE } from "../theme";
import { BarreProgression } from "./BarreProgression";
import { Chrono } from "./Chrono";
import { BulleExplication } from "./BulleExplication";
import { CarteQuiz } from "./CarteQuiz";
import { Mascotte, type EtatMascotte } from "./Mascotte";
import { FondCarte } from "./Fond";
import { FPS, secondesCritiques, type MinutageQuestion } from "../minutage";
import { ouvertureBec, type QuestionVideo } from "../types";
import { choisirTenue } from "../tenues";
import { useCurrentFrame } from "remotion";

const f = (s: number) => Math.round(s * FPS);

export const Question = ({ q, m, index, couleur, dureeChrono, date }: { q: QuestionVideo; m: MinutageQuestion; index: number; couleur: string; dureeChrono: number; date: string }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const enChrono = frame >= m.debutChrono && frame < m.debutRevelation;
  const revele = frame >= m.debutRevelation;
  const secondesRestantes = Math.ceil(dureeChrono - (frame - m.debutChrono) / FPS);

  const voixEnCours = (frame >= m.debutVoix && frame < m.debutVoix + f(q.audioLecture.duree)) || (frame >= m.debutVoixReponse && frame < m.debutVoixReponse + f(q.audioReponse.duree));
  const ouverture = ouvertureBec(q.audioLecture, m.debutVoix, frame) ?? ouvertureBec(q.audioReponse, m.debutVoixReponse, frame);
  const etat: EtatMascotte = revele ? (voixEnCours ? "parle" : "content") : enChrono ? (secondesRestantes <= secondesCritiques(dureeChrono) ? "stresse" : "neutre") : voixEnCours ? "parle" : "neutre";

  return (
    <>
      <FondCarte />
      <BarreProgression index={index} avancement={frame / durationInFrames} />
      <CarteQuiz numero={index + 1} total={10} categorie={q.categorie} texte={q.question} choix={q.choix} debutChoix={m.debutChoix} bonne={q.bonneReponse} revele={revele} debutRevelation={m.debutRevelation} duree={durationInFrames} image={q.image} couleur={couleur} />
      <Mascotte x={MARGE_GAUCHE + 20} y={1350} etat={etat} ouverture={ouverture} tenue={choisirTenue(date, q.categorie, q.accessoires)} />
      {enChrono ? (
        <Sequence from={m.debutChrono} durationInFrames={f(dureeChrono)} layout="none">
          <Chrono duree={dureeChrono} />
        </Sequence>
      ) : null}
      {revele ? (
        <Sequence from={m.debutRevelation} layout="none">
          <BulleExplication texte={q.explication} />
        </Sequence>
      ) : null}

      <Sequence from={m.debutVoix} layout="none">
        <Audio src={staticFile(q.audioLecture.fichier)} />
      </Sequence>
      {Array.from({ length: dureeChrono }, (_, k) => (
        <Sequence key={k} from={m.debutChrono + k * FPS} durationInFrames={FPS} layout="none">
          <Audio src={staticFile(dureeChrono - k <= secondesCritiques(dureeChrono) ? "sons/tic-aigu.wav" : "sons/tic.wav")} volume={0.7} />
        </Sequence>
      ))}
      <Sequence from={m.debutRevelation} layout="none">
        <Audio src={staticFile("sons/fin.wav")} volume={0.6} />
        <Audio src={staticFile("sons/ding.wav")} volume={0.6} />
      </Sequence>
      <Sequence from={m.debutVoixReponse} layout="none">
        <Audio src={staticFile(q.audioReponse.fichier)} />
      </Sequence>
    </>
  );
};

export { LARGEUR_UTILE };
