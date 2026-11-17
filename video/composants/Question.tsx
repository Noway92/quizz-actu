import { Audio, Sequence, staticFile, useVideoConfig } from "remotion";
import { MARGE_GAUCHE, LARGEUR_UTILE } from "../theme";
import { BarreProgression } from "./BarreProgression";
import { Chrono } from "./Chrono";
import { BulleExplication } from "./BulleExplication";
import { CarteQuestion, EnTete } from "./CarteQuestion";
import { Choix } from "./Choix";
import { Mascotte, type EtatMascotte } from "./Mascotte";
import { Fond } from "./Fond";
import { FPS, secondesCritiques, type MinutageQuestion } from "../minutage";
import type { QuestionVideo } from "../types";
import { useCurrentFrame } from "remotion";

const f = (s: number) => Math.round(s * FPS);

export const Question = ({ q, m, index, couleur, dureeChrono }: { q: QuestionVideo; m: MinutageQuestion; index: number; couleur: string; dureeChrono: number }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const enChrono = frame >= m.debutChrono && frame < m.debutRevelation;
  const revele = frame >= m.debutRevelation;
  const secondesRestantes = Math.ceil(dureeChrono - (frame - m.debutChrono) / FPS);

  const voixEnCours = (frame >= m.debutVoix && frame < m.debutVoix + f(q.audioLecture.duree)) || (frame >= m.debutVoixReponse && frame < m.debutVoixReponse + f(q.audioReponse.duree));
  const etat: EtatMascotte = revele ? (voixEnCours ? "parle" : "content") : enChrono ? (secondesRestantes <= secondesCritiques(dureeChrono) ? "stresse" : "neutre") : voixEnCours ? "parle" : "neutre";

  return (
    <>
      <Fond couleur={couleur} />
      <BarreProgression index={index} avancement={frame / durationInFrames} />
      <EnTete numero={index + 1} total={10} categorie={q.categorie} couleur={couleur} />
      <CarteQuestion texte={q.question} />
      <Choix choix={q.choix} debut={m.debutChoix} bonne={q.bonneReponse} revele={revele} debutRevelation={m.debutRevelation} couleur={couleur} />
      <Mascotte x={MARGE_GAUCHE + 20} y={1350} etat={etat} />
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
