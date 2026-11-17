import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { NOIR, POLICE } from "../theme";

export const BulleExplication = ({ texte }: { texte: string }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame, fps, config: { damping: 12, stiffness: 150 } });
  return (
    <div
      style={{
        position: "absolute",
        left: 300,
        top: 1330,
        width: 650,
        height: 200,
        boxSizing: "border-box",
        padding: "0 32px",
        display: "flex",
        alignItems: "center",
        background: "#fff",
        color: NOIR,
        borderRadius: 36,
        fontFamily: POLICE,
        fontWeight: 700,
        fontSize: texte.length > 110 ? 32 : 38,
        lineHeight: 1.15,
        boxShadow: "0 12px 34px rgba(0,0,0,0.35)",
        transform: `scale(${interpolate(pop, [0, 1], [0.8, 1])})`,
        transformOrigin: "left center",
        opacity: pop,
      }}
    >
      {texte}
    </div>
  );
};
