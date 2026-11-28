import { AbsoluteFill, Audio, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { MARGE_GAUCHE, LARGEUR_UTILE, POLICE } from "../theme";
import { FondCarte } from "./Fond";
import { ENCRE } from "../styles-carte";
import { Mascotte } from "./Mascotte";
import { choisirTenue } from "../tenues";
import { ouvertureBec, type Audio as AudioDonnee } from "../types";

const DEBUT_VOIX = 4;
const ACCROCHE_HAUT = "Tu te crois à l'affût de l'actu ?";
const ACCROCHE_BAS = "Prouve-le en 10 questions !";

const MascotteAccueil = ({ date, audio }: { date: string; audio?: AudioDonnee }) => {
  const frame = useCurrentFrame();
  return (
    <Mascotte
      x={MARGE_GAUCHE + 280}
      y={1000}
      taille={320}
      etat="salut"
      ouverture={audio ? ouvertureBec(audio, DEBUT_VOIX, frame) : undefined}
      tenue={choisirTenue(date)}
    />
  );
};

const dateLongue = (iso: string) => {
  const mois = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
  const [a, m, j] = iso.split("-").map(Number);
  return `${j === 1 ? "1er" : j} ${mois[m - 1]} ${a}`;
};

const PASTILLES_CATEGORIES = [
  { nom: "FRANCE", couleur: "#2563eb", x: 110, y: 240, angle: -8, delai: 24 },
  { nom: "MONDE", couleur: "#16a34a", x: 750, y: 230, angle: 7, delai: 28 },
  { nom: "TECH", couleur: "#7c3aed", x: 95, y: 865, angle: 6, delai: 32 },
  { nom: "INSOLITE", couleur: "#ea580c", x: 735, y: 860, angle: -6, delai: 36 },
];

/**
 * Option 1 : Gros plan dynamique sur le Pigeon qui fait coucou, puis dézoom sec vers une Une de journal « QUIZ ACTU ».
 */
export const IntroOption1 = ({ date, audio }: { date: string; couleur?: string; audio?: AudioDonnee }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const entreePigeon = spring({ frame, fps, config: { damping: 11, stiffness: 150 } });
  const dezoom = spring({ frame: Math.max(0, frame - 18), fps, config: { damping: 12, stiffness: 125 } });
  const une = spring({ frame: Math.max(0, frame - 20), fps, config: { damping: 11, stiffness: 145 } });
  const accroche = spring({ frame: Math.max(0, frame - 30), fps, config: { damping: 12, stiffness: 140 } });

  const echellePigeon = interpolate(dezoom, [0, 1], [1.95, 1]);
  const yPigeon = interpolate(entreePigeon, [0, 1], [1600, 620]) + interpolate(dezoom, [0, 1], [0, 440]);
  const xPigeon = interpolate(dezoom, [0, 1], [380, MARGE_GAUCHE + 260]);
  const rotationRayons = frame * 0.7;

  return (
    <AbsoluteFill>
      <FondCarte />
      {/* Rayons subtils derrière le gros plan du Pigeon */}
      <div
        style={{
          position: "absolute",
          inset: -200,
          opacity: interpolate(dezoom, [0, 1], [0.22, 0.06]),
          background:
            "repeating-conic-gradient(from 0deg, #ffc61a 0deg 15deg, transparent 15deg 30deg)",
          transform: `rotate(${rotationRayons}deg)`,
          pointerEvents: "none",
        }}
      />

      {/* Pastilles de catégories qui poppent autour de la Une */}
      {PASTILLES_CATEGORIES.map((p) => {
        const pop = spring({ frame: Math.max(0, frame - p.delai), fps, config: { damping: 10, stiffness: 180 } });
        return (
          <div
            key={p.nom}
            style={{
              position: "absolute",
              left: p.x,
              top: p.y,
              transform: `rotate(${p.angle}deg) scale(${pop})`,
              opacity: pop,
              background: p.couleur,
              color: "#fff",
              fontFamily: POLICE,
              fontWeight: 900,
              fontSize: 34,
              padding: "10px 22px",
              borderRadius: 12,
              border: `5px solid ${ENCRE}`,
              boxShadow: `7px 7px 0 ${ENCRE}`,
            }}
          >
            {p.nom}
          </div>
        );
      })}

      {/* Une de journal « QUIZ ACTU » */}
      <div
        style={{
          position: "absolute",
          top: 330,
          left: MARGE_GAUCHE,
          width: LARGEUR_UTILE,
          transform: `translateY(${interpolate(une, [0, 1], [-180, 0])}px) scale(${interpolate(une, [0, 1], [0.75, 1])}) rotate(-1.5deg)`,
          opacity: une,
          background: "#fff",
          border: `7px solid ${ENCRE}`,
          borderRadius: 24,
          boxShadow: `16px 16px 0 ${ENCRE}`,
          padding: "34px 36px 40px",
          textAlign: "center",
          fontFamily: POLICE,
        }}
      >
        <div
          style={{
            display: "inline-block",
            background: "#ffc61a",
            border: `6px solid ${ENCRE}`,
            boxShadow: `8px 8px 0 ${ENCRE}`,
            padding: "10px 36px",
            fontSize: 112,
            fontWeight: 900,
            color: ENCRE,
            lineHeight: 1,
            letterSpacing: 2,
          }}
        >
          QUIZ ACTU
        </div>
        <div
          style={{
            marginTop: 24,
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            gap: 18,
            borderTop: `4px solid ${ENCRE}`,
            borderBottom: `4px solid ${ENCRE}`,
            padding: "12px 0",
            fontSize: 40,
            fontWeight: 800,
            color: ENCRE,
          }}
        >
          <span style={{ color: "#e8374b", fontWeight: 900 }}>ÉDITION DU</span>
          <span>{dateLongue(date).toUpperCase()}</span>
        </div>
        <div
          style={{
            marginTop: 26,
            transform: `scale(${interpolate(accroche, [0, 1], [0.85, 1])})`,
            opacity: accroche,
            color: ENCRE,
          }}
        >
          <div style={{ fontSize: 44, fontWeight: 800, lineHeight: 1.2 }}>{ACCROCHE_HAUT}</div>
          <div style={{ fontSize: 50, fontWeight: 900, color: "#e8374b", marginTop: 8 }}>{ACCROCHE_BAS}</div>
        </div>
      </div>

      {/* Pigeon en gros plan puis en bas */}
      <div
        style={{
          position: "absolute",
          left: xPigeon,
          top: yPigeon,
          transform: `scale(${echellePigeon})`,
          transformOrigin: "center center",
        }}
      >
        <Mascotte
          x={0}
          y={0}
          taille={360}
          etat={frame < 18 ? "salut" : "content"}
          ouverture={audio ? ouvertureBec(audio, DEBUT_VOIX, frame) : undefined}
          tenue={choisirTenue(date)}
        />
      </div>

      {audio ? (
        <Sequence from={DEBUT_VOIX} layout="none">
          <Audio src={staticFile(audio.fichier)} />
        </Sequence>
      ) : null}
    </AbsoluteFill>
  );
};

// Intro active de la vidéo principale (Option 1 : gros plan Pigeon puis dézoom Une de journal).
export const Intro = IntroOption1;

const TitreOutro = ({ ligne1, ligne2, ligne3 }: { ligne1: string; ligne2: string; ligne3?: string }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = (decalage: number) => spring({ frame: frame - decalage, fps, config: { damping: 11, stiffness: 140 } });
  const style = (decalage: number, taille: number, poids = 900) => ({
    transform: `scale(${interpolate(pop(decalage), [0, 1], [0.6, 1])})`,
    opacity: pop(decalage),
    fontSize: taille,
    fontWeight: poids,
    color: ENCRE,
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

export const Outro = ({ date, audio }: { date: string; couleur: string; audio: AudioDonnee }) => (
  <>
    <FondCarte />
    <TitreOutro ligne1="TON SCORE ?" ligne2="Dis-le en commentaire" ligne3="Rendez-vous demain !" />
    <MascotteAccueil date={date} audio={audio} />
    <Sequence from={DEBUT_VOIX} layout="none">
      <Audio src={staticFile(audio.fichier)} />
    </Sequence>
  </>
);
