import { Audio, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { MARGE_GAUCHE, LARGEUR_UTILE, POLICE } from "../theme";
import { ENCRE } from "../styles-carte";
import { BarreProgression } from "./BarreProgression";
import { Chrono } from "./Chrono";
import { BulleExplication } from "./BulleExplication";
import { CarteQuiz } from "./CarteQuiz";
import { Mascotte } from "./Mascotte";
import { FondCarte } from "./Fond";
import { RelaisEffets } from "./RelaisEffets";
import { FPS, secondesCritiques, type MinutageQuestion } from "../minutage";
import { ouvertureBec, type QuestionVideo } from "../types";
import type { Accessoire } from "../../config/tenues";
import type { Relais } from "../tenues";
import { DUREE_RELAIS, IMPACT_RELAIS, trajectoireAncien, trajectoireNouveau } from "../relais";
import { choisirPosePigeon, choisirScenette } from "../scenettes";

const f = (s: number) => Math.round(s * FPS);

const CONFETTIS = [
  { dx: -115, dy: -135, rot: -45, couleur: "#ffc61a", w: 18, h: 12 },
  { dx: -65, dy: -175, rot: 25, couleur: "#ef4444", w: 14, h: 14 },
  { dx: 10, dy: -185, rot: 60, couleur: "#22c55e", w: 18, h: 10 },
  { dx: 80, dy: -160, rot: -30, couleur: "#2563eb", w: 16, h: 12 },
  { dx: 125, dy: -110, rot: 40, couleur: "#ec4899", w: 14, h: 14 },
  { dx: -95, dy: -65, rot: 75, couleur: "#f97316", w: 16, h: 10 },
  { dx: 110, dy: -45, rot: -55, couleur: "#7c3aed", w: 16, h: 12 },
];

const Confettis = ({ cx, cy }: { cx: number; cy: number }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const eclat = spring({ frame, fps, config: { damping: 12, stiffness: 120 } });
  const opacite = interpolate(frame, [0, 14, 34], [0, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  if (opacite <= 0) return null;
  return (
    <>
      {CONFETTIS.map((c, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: cx + c.dx * eclat,
            top: cy + c.dy * eclat + frame * 1.1,
            width: c.w,
            height: c.h,
            background: c.couleur,
            border: `2px solid ${ENCRE}`,
            borderRadius: 3,
            transform: `rotate(${c.rot + frame * 6}deg)`,
            opacity: opacite,
            pointerEvents: "none",
          }}
        />
      ))}
    </>
  );
};

export const Question = ({
  q,
  m,
  index,
  total = 10,
  couleur,
  dureeChrono,
  tenue,
  tenuePrecedente,
  relais = null,
  editionSpeciale = false,
}: {
  q: QuestionVideo;
  m: MinutageQuestion;
  index: number;
  total?: number;
  couleur: string;
  dureeChrono: number;
  tenue: Accessoire[];
  tenuePrecedente: Accessoire[];
  relais?: Relais | null;
  editionSpeciale?: boolean;
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const enChrono = frame >= m.debutChrono && frame < m.debutRevelation;
  const revele = frame >= m.debutRevelation;
  const secondesRestantes = Math.ceil(dureeChrono - (frame - m.debutChrono) / FPS);
  const enChronoCritique = enChrono && secondesRestantes <= secondesCritiques(dureeChrono);
  const estExpert = index + 1 >= 8 || q.difficulte >= 3;

  const estReporter =
    m.debutVoixReporter !== undefined &&
    q.audioReporter !== undefined &&
    frame >= m.debutVoixReporter &&
    frame < m.debutVoixReporter + f(q.audioReporter.duree);

  const voixEnCours =
    (frame >= m.debutVoix && frame < m.debutVoix + f(q.audioLecture.duree)) ||
    (frame >= m.debutVoixReponse && frame < m.debutVoixReponse + f(q.audioReponse.duree)) ||
    estReporter;

  const ouverture =
    ouvertureBec(q.audioLecture, m.debutVoix, frame) ??
    ouvertureBec(q.audioReponse, m.debutVoixReponse, frame) ??
    (q.audioReporter && m.debutVoixReporter !== undefined ? ouvertureBec(q.audioReporter, m.debutVoixReporter, frame) : undefined);

  const scenette = choisirScenette({
    index,
    categorie: q.categorie,
    difficulte: q.difficulte,
    relais: relais !== null,
  });

  const enRelais = relais !== null && frame < DUREE_RELAIS;
  const posePigeon = choisirPosePigeon({
    scenette,
    categorie: q.categorie,
    enChrono,
    enChronoCritique,
    revele,
    voixEnCours,
    estReporter,
    index,
  });
  // Pendant la course du nouveau pigeon : il montre du doigt, puis réagit au choc.
  const pose = relais && frame < IMPACT_RELAIS ? "montre" : posePigeon;

  // Seules les pièces qui viennent d'apparaître font leur « pop » ; avec un relais, le nouveau pigeon arrive déjà équipé.
  const tenueStable = relais ? tenue : tenue.filter((a) => tenuePrecedente.includes(a));

  // Position & animations du Pigeon selon la scénette active (taille nettement agrandie : 315–330 px).
  const entreePigeon = spring({ frame, fps, config: { damping: 12, stiffness: 150 } });
  const transitionRev = revele ? spring({ frame: frame - m.debutRevelation, fps, config: { damping: 11, stiffness: 160 } }) : 0;
  const rebond = Math.sin(frame / 18) * 5;

  let xPigeon = MARGE_GAUCHE - 20;
  let yPigeon = 1255 + rebond;
  let taillePigeon = 320;
  let echellePigeon = 1;
  let echelleX = 1;
  let echelleY = 1;
  let rotationPigeon = 0;

  if (scenette === "penche-cote") {
    xPigeon = interpolate(entreePigeon, [0, 1], [-180, MARGE_GAUCHE - 45]) + interpolate(transitionRev, [0, 1], [0, 28]);
    yPigeon = 1250 + rebond;
    taillePigeon = 325;
  } else if (scenette === "renverse-insolite") {
    // Arrive la tête en bas depuis le haut pendant la lecture/chrono, puis descend à côté du Post-it à la révélation.
    const yHaut = interpolate(entreePigeon, [0, 1], [-220, 145]);
    xPigeon = interpolate(transitionRev, [0, 1], [650, MARGE_GAUCHE - 18]);
    yPigeon = interpolate(transitionRev, [0, 1], [yHaut, 1255]) + (revele ? rebond : 0);
    taillePigeon = Math.round(interpolate(transitionRev, [0, 1], [275, 320]));
  } else if (scenette === "perche-postit") {
    xPigeon = MARGE_GAUCHE - 18 + interpolate(transitionRev, [0, 1], [0, 24]);
    yPigeon = 1260 - interpolate(transitionRev, [0, 1], [0, 22]) + rebond;
    taillePigeon = Math.round(interpolate(transitionRev, [0, 1], [315, 330]));
  } else if (scenette === "relais-duo" && relais) {
    const t = trajectoireNouveau(relais.direction, frame);
    const calme = interpolate(frame, [DUREE_RELAIS - 12, DUREE_RELAIS + 4], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    xPigeon = t.x;
    yPigeon = t.y + rebond * calme;
    echelleX = t.echelleX;
    echelleY = t.echelleY;
    rotationPigeon = t.rotation;
  }

  // Stress visuel dans les dernières secondes du chrono : léger zoom + tremblement.
  if (enChronoCritique) {
    echellePigeon = 1.07 + Math.sin(frame * 1.4) * 0.025;
    xPigeon += Math.sin(frame * 2.5) * 6;
  } else if (estReporter) {
    echellePigeon = 1.05;
  }

  const ancien = enRelais && relais ? trajectoireAncien(relais.direction, frame, index % 2 === 0 ? 1 : -1) : null;

  return (
    <>
      <FondCarte expert={estExpert} editionSpeciale={editionSpeciale} />
      <BarreProgression index={index} avancement={frame / durationInFrames} total={total} />
      <CarteQuiz
        numero={index + 1}
        total={total}
        categorie={q.categorie}
        difficulte={q.difficulte}
        texte={q.question}
        choix={q.choix}
        debutChoix={m.debutChoix}
        debutVoix={m.debutVoix}
        dureeVoix={f(q.audioLecture.duree)}
        debutChrono={m.debutChrono}
        bonne={q.bonneReponse}
        revele={revele}
        debutRevelation={m.debutRevelation}
        duree={durationInFrames}
        image={q.image}
        couleur={couleur}
        editionSpeciale={editionSpeciale}
      />

      {ancien && relais ? (
        <Mascotte
          x={ancien.x}
          y={ancien.y}
          taille={310}
          etat="surpris"
          tenue={tenuePrecedente}
          tenueStable={tenuePrecedente}
          style={{
            opacity: ancien.opacite,
            transform: `rotate(${ancien.rotation}deg) scale(${ancien.echelleX}, ${ancien.echelleY})`,
            transformOrigin: "center center",
            zIndex: 2,
          }}
        />
      ) : null}

      <Mascotte
        x={xPigeon}
        y={yPigeon}
        taille={taillePigeon}
        etat={pose}
        ouverture={ouverture}
        tenue={tenue}
        tenueStable={tenueStable}
        style={{
          transform: `rotate(${rotationPigeon}deg) scale(${echellePigeon * echelleX}, ${echellePigeon * echelleY})`,
          transformOrigin: "center bottom",
          zIndex: scenette === "renverse-insolite" && !revele ? 6 : 3,
        }}
      />

      {relais ? <RelaisEffets relais={relais} /> : null}

      {estReporter ? (
        <div
          style={{
            position: "absolute",
            left: MARGE_GAUCHE,
            top: 1222,
            background: "#dc2626",
            color: "#fff",
            fontFamily: POLICE,
            fontWeight: 900,
            fontSize: 22,
            letterSpacing: 1.4,
            padding: "5px 14px",
            borderRadius: 10,
            border: `3px solid ${ENCRE}`,
            boxShadow: `4px 4px 0 ${ENCRE}`,
            zIndex: 7,
          }}
        >
          ● DIRECT PIGEON
        </div>
      ) : null}

      {enChrono ? (
        <Sequence from={m.debutChrono} durationInFrames={f(dureeChrono)} layout="none">
          <Chrono duree={dureeChrono} />
        </Sequence>
      ) : null}

      {revele ? (
        <Sequence from={m.debutRevelation} layout="none">
          <BulleExplication texte={q.explication} etiquette={q.funFact ? "FLASH DU PIGEON" : "NOTE DU PIGEON"} />
          <Confettis cx={MARGE_GAUCHE + 140} cy={1350} />
        </Sequence>
      ) : null}

      {/* Habillage sonore parcimonieux : son discret à l'entrée du niveau expert (Q8). */}
      {index === 7 ? (
        <Sequence from={2} durationInFrames={FPS} layout="none">
          <Audio src={staticFile("sons/ding.wav")} volume={0.3} />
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
      {q.audioReporter && m.debutVoixReporter !== undefined ? (
        <Sequence from={m.debutVoixReporter} layout="none">
          <Audio src={staticFile(q.audioReporter.fichier)} />
        </Sequence>
      ) : null}
    </>
  );
};

export { LARGEUR_UTILE };
