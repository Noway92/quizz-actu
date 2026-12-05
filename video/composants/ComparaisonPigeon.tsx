import { AbsoluteFill } from "remotion";
import { Pigeon as Nouveau, type PosePigeon } from "./Pigeon";
import { Pigeon as Ancien } from "./PigeonAncien";

const POSES: PosePigeon[] = ["neutre", "parle", "salut", "content", "surpris", "stresse"];

export const ComparaisonPigeon = () => (
  <AbsoluteFill style={{ background: "#FDF6E3", fontFamily: "sans-serif", fontWeight: 800, fontSize: 34, padding: 30 }}>
    <div style={{ display: "flex", justifyContent: "space-around", marginBottom: 10, fontSize: 46 }}>
      <span>ANCIEN</span><span>NOUVEAU</span>
    </div>
    {POSES.map((p) => (
      <div key={p} style={{ display: "flex", alignItems: "center", justifyContent: "space-around", height: 290 }}>
        <Ancien pose={p} taille={280} style={{ overflow: "visible" }} />
        <span style={{ fontSize: 30, opacity: 0.6 }}>{p}</span>
        <Nouveau pose={p} taille={280} style={{ overflow: "visible" }} />
      </div>
    ))}
  </AbsoluteFill>
);
