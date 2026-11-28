import { AbsoluteFill } from "remotion";
import { ACCROCHES, type Accessoire } from "../config/tenues";
import { Pigeon, type PosePigeon } from "./composants/Pigeon";

const POSES: PosePigeon[] = ["neutre", "parle", "salut", "reflechit", "stresse", "montre", "content", "surpris", "penche", "renverse"];
const ACCESSOIRES = Object.keys(ACCROCHES) as Accessoire[];
const OBJETS_MAIN = ACCESSOIRES.filter((a) => ACCROCHES[a] === "mainDroite");
const POSES_AILE: PosePigeon[] = ["salut", "content", "reflechit", "renverse"];

const Case = ({ pose, nom, accessoires, taille }: { pose: PosePigeon; nom: string; accessoires?: Accessoire[]; taille: number }) => (
  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", fontFamily: "sans-serif", fontSize: 28, fontWeight: 700 }}>
    <Pigeon pose={pose} taille={taille} accessoires={accessoires} style={{ overflow: "visible" }} />
    {nom}
  </div>
);

const fond = { background: "#FDF6E3", flexDirection: "row", flexWrap: "wrap", alignContent: "center", justifyContent: "center", gap: 20 } as const;

// Planches de contrôle de la mascotte (studio : compositions « Poses » et « Tenues »).
export const PlanchePoses = () => (
  <AbsoluteFill style={fond}>
    {POSES.map((pose) => <Case key={pose} pose={pose} nom={pose} taille={340} />)}
  </AbsoluteFill>
);

export const PlancheTenues = () => (
  <AbsoluteFill style={fond}>
    {ACCESSOIRES.map((a) => <Case key={a} pose="neutre" nom={a} accessoires={[a]} taille={250} />)}
  </AbsoluteFill>
);

export const PlanchePriseEnMain = () => (
  <AbsoluteFill style={fond}>
    {OBJETS_MAIN.flatMap((a) =>
      POSES_AILE.map((pose) => <Case key={`${a}-${pose}`} pose={pose} nom={`${a} (${pose})`} accessoires={[a]} taille={230} />),
    )}
  </AbsoluteFill>
);
