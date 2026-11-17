import { Audio, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { BLANC, contourTexte, MARGE_GAUCHE, LARGEUR_UTILE, POLICE } from "../theme";
import { Fond } from "./Fond";
import { Mascotte } from "./Mascotte";
import type { Audio as AudioDonnee } from "../types";

const dateLongue = (iso: string) => {
  const mois = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
  const [a, m, j] = iso.split("-").map(Number);
  return `${j === 1 ? "1er" : j} ${mois[m - 1]} ${a}`;
};

const Titre = ({ ligne1, ligne2, ligne3 }: { ligne1: string; ligne2: string; ligne3?: string }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = (decalage: number) => spring({ frame: frame - decalage, fps, config: { damping: 11, stiffness: 140 } });
  const style = (decalage: number, taille: number, poids = 900) => ({
    transform: `scale(${interpolate(pop(decalage), [0, 1], [0.6, 1])})`,
    opacity: pop(decalage),
    fontSize: taille,
    fontWeight: poids,
    color: BLANC,
    textShadow: contourTexte,
    lineHeight: 1.05,
  });
  return (
    <div style={{ position: "absolute", top: 380, left: MARGE_GAUCHE, width: LARGEUR_UTILE, textAlign: "center", fontFamily: POLICE }}>
      <div style={style(0, 150)}>{ligne1}</div>
      <div style={{ ...style(5, 66, 700), marginTop: 20 }}>{ligne2}</div>
      {ligne3 ? <div style={{ ...style(12, 60, 700), marginTop: 40 }}>{ligne3}</div> : null}
    </div>
  );
};

export const Intro = ({ date, couleur, audio }: { date: string; couleur: string; audio: AudioDonnee }) => (
  <>
    <Fond couleur={couleur} />
    <Titre ligne1="QUIZ ACTU" ligne2={dateLongue(date)} ligne3="10 questions. Tu fais combien ?" />
    <Mascotte x={MARGE_GAUCHE + 280} y={1000} taille={320} etat="content" />
    <Sequence from={4} layout="none">
      <Audio src={staticFile(audio.fichier)} />
    </Sequence>
  </>
);

export const Outro = ({ couleur, audio }: { couleur: string; audio: AudioDonnee }) => (
  <>
    <Fond couleur={couleur} />
    <Titre ligne1="TON SCORE ?" ligne2="Dis-le en commentaire" ligne3="Rendez-vous demain !" />
    <Mascotte x={MARGE_GAUCHE + 280} y={1000} taille={320} etat="content" />
    <Sequence from={4} layout="none">
      <Audio src={staticFile(audio.fichier)} />
    </Sequence>
  </>
);
