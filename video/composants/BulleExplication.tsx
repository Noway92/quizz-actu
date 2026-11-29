import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { POLICE } from "../theme";
import { ENCRE } from "../styles-carte";

export const BulleExplication = ({ texte, etiquette = "NOTE DU PIGEON" }: { texte: string; etiquette?: string }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame, fps, config: { damping: 11, stiffness: 165 } });
  const oscillation = Math.sin(frame / 22) * 0.4;
  const angle = interpolate(pop, [0, 1], [-8, -1.6]) + oscillation;
  const taillePolice = texte.length > 130 ? 33 : texte.length > 95 ? 37 : 41;

  return (
    <div
      style={{
        position: "absolute",
        left: 345,
        top: 1290,
        width: 605,
        minHeight: 235,
        maxHeight: 260,
        boxSizing: "border-box",
        padding: "30px 30px 24px",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        background: "linear-gradient(170deg, #fff7a8 0%, #fde68a 100%)",
        color: ENCRE,
        border: `5px solid ${ENCRE}`,
        borderRadius: "6px 6px 28px 6px",
        fontFamily: POLICE,
        boxShadow: `10px 12px 0 ${ENCRE}`,
        transform: `translateY(${interpolate(pop, [0, 1], [36, 0])}px) rotate(${angle}deg) scale(${interpolate(pop, [0, 1], [0.84, 1])})`,
        transformOrigin: "top center",
        opacity: pop,
      }}
    >
      {/* Ruban adhésif translucide scotché en haut du post-it */}
      <div
        style={{
          position: "absolute",
          top: -22,
          left: "50%",
          width: 146,
          height: 36,
          transform: "translateX(-50%) rotate(2.5deg)",
          background: "rgba(255, 255, 255, 0.72)",
          border: "2px solid rgba(20, 20, 20, 0.25)",
          boxShadow: "0 2px 6px rgba(0,0,0,0.12)",
        }}
      />
      {/* En-tête tamponnée discrète */}
      <div
        style={{
          fontSize: 22,
          fontWeight: 900,
          letterSpacing: 1.5,
          color: "#9a3412",
          marginBottom: 8,
          textTransform: "uppercase",
        }}
      >
        {etiquette}
      </div>
      <div
        style={{
          fontWeight: 800,
          fontSize: taillePolice,
          lineHeight: 1.16,
          color: ENCRE,
        }}
      >
        {texte}
      </div>
      {/* Coin inférieur droit légèrement replié */}
      <div
        style={{
          position: "absolute",
          right: 0,
          bottom: 0,
          width: 30,
          height: 30,
          background: "linear-gradient(135deg, #eab308 50%, transparent 50%)",
          borderTopLeftRadius: 8,
          opacity: 0.7,
        }}
      />
    </div>
  );
};
