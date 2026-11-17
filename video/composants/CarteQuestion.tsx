import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { BLANC, contourTexte, LARGEUR_UTILE, MARGE_GAUCHE, NOIR, NOMS_CATEGORIES, POLICE } from "../theme";

export const EnTete = ({ numero, total, categorie, couleur }: { numero: number; total: number; categorie: string; couleur: string }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame, fps, config: { damping: 12, stiffness: 160 } });
  return (
    <div style={{ position: "absolute", top: 112, left: MARGE_GAUCHE, width: LARGEUR_UTILE, display: "flex", justifyContent: "space-between", alignItems: "center", fontFamily: POLICE }}>
      <div style={{ transform: `scale(${pop})`, transformOrigin: "left center", background: BLANC, color: couleur, fontWeight: 900, fontSize: 40, padding: "10px 28px", borderRadius: 40, letterSpacing: 2 }}>
        {NOMS_CATEGORIES[categorie] ?? categorie.toUpperCase()}
      </div>
      <div style={{ color: BLANC, fontWeight: 900, fontSize: 46, textShadow: contourTexte }}>
        Question {numero}/{total}
      </div>
    </div>
  );
};

export const CarteQuestion = ({ texte }: { texte: string }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame: frame - 2, fps, config: { damping: 14, stiffness: 140 } });
  const taille = texte.length <= 70 ? 70 : texte.length <= 110 ? 60 : 52;
  return (
    <div
      style={{
        position: "absolute",
        top: 220,
        left: MARGE_GAUCHE,
        width: LARGEUR_UTILE,
        height: 450,
        boxSizing: "border-box",
        padding: "0 44px",
        background: BLANC,
        borderRadius: 44,
        boxShadow: "0 18px 50px rgba(0,0,0,0.35)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        textAlign: "center",
        fontFamily: POLICE,
        fontWeight: 900,
        fontSize: taille,
        lineHeight: 1.12,
        color: NOIR,
        transform: `scale(${interpolate(pop, [0, 1], [0.85, 1])})`,
        opacity: pop,
      }}
    >
      {texte}
    </div>
  );
};
