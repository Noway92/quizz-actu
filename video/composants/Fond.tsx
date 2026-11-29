import { AbsoluteFill, useCurrentFrame } from "remotion";
import { NOIR } from "../theme";
import { FOND_PAPIER } from "../styles-carte";

export const FondCarte = ({ expert = false, editionSpeciale = false }: { expert?: boolean; editionSpeciale?: boolean }) => {
  const couleurBase = editionSpeciale ? "#f5dfd8" : expert ? "#eedbc3" : FOND_PAPIER;
  const couleurTrame = editionSpeciale ? "rgba(232, 55, 75, 0.08)" : expert ? "rgba(180, 83, 9, 0.09)" : "rgba(20, 20, 20, 0.045)";
  return (
    <AbsoluteFill
      style={{
        backgroundColor: couleurBase,
        backgroundImage: `radial-gradient(${couleurTrame} 2px, transparent 2px)`,
        backgroundSize: "28px 28px",
      }}
    >
      {expert || editionSpeciale ? (
        <AbsoluteFill
          style={{
            background: editionSpeciale
              ? "radial-gradient(circle at 50% 45%, transparent 45%, rgba(220, 38, 38, 0.16) 100%)"
              : "radial-gradient(circle at 50% 45%, transparent 48%, rgba(180, 83, 9, 0.18) 100%)",
            pointerEvents: "none",
          }}
        />
      ) : null}
    </AbsoluteFill>
  );
};

export const Fond = ({ couleur }: { couleur: string }) => {
  const frame = useCurrentFrame();
  const zoom = 1 + frame * 0.00012;
  const bulle = (x: number, y: number, taille: number, phase: number, opacite: number) => (
    <div
      style={{
        position: "absolute",
        left: x + Math.sin((frame + phase) / 70) * 60 - taille / 2,
        top: y + Math.cos((frame + phase) / 90) * 80 - taille / 2,
        width: taille,
        height: taille,
        borderRadius: "50%",
        background: `radial-gradient(circle, rgba(255,255,255,${opacite}) 0%, rgba(255,255,255,0) 65%)`,
      }}
    />
  );
  return (
    <AbsoluteFill style={{ background: `linear-gradient(165deg, ${couleur} 0%, ${NOIR} 92%)` }}>
      <AbsoluteFill style={{ transform: `scale(${zoom})` }}>
        {bulle(200, 420, 900, 0, 0.18)}
        {bulle(880, 1100, 800, 120, 0.12)}
        {bulle(300, 1700, 700, 240, 0.1)}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
