import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { BLANC, LARGEUR_UTILE, MARGE_GAUCHE, NOIR, POLICE, VERT } from "../theme";

const LETTRES = ["A", "B", "C", "D"];
const HAUTEUR_CHOIX = 128;
const ECART = 20;
export const HAUT_CHOIX = 716;

export const Choix = ({ choix, debut, bonne, revele, debutRevelation, couleur }: { choix: string[]; debut: number[]; bonne: number; revele: boolean; debutRevelation: number; couleur: string }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  return (
    <>
      {choix.map((texte, i) => {
        const entree = spring({ frame: frame - debut[i], fps, config: { damping: 13, stiffness: 170 } });
        const estBonne = i === bonne;
        const apres = revele ? spring({ frame: frame - debutRevelation, fps, config: { damping: 8, stiffness: 200 } }) : 0;
        const echelle = interpolate(entree, [0, 1], [0.7, 1]) * (revele && estBonne ? 1 + 0.05 * apres : 1);
        const fond = revele && estBonne ? VERT : BLANC;
        const couleurTexte = revele && estBonne ? BLANC : NOIR;
        const opacite = frame < debut[i] ? 0 : revele && !estBonne ? interpolate(apres, [0, 1], [1, 0.3]) : 1;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              top: HAUT_CHOIX + i * (HAUTEUR_CHOIX + ECART),
              left: MARGE_GAUCHE,
              width: LARGEUR_UTILE,
              height: HAUTEUR_CHOIX,
              boxSizing: "border-box",
              padding: "0 28px 0 24px",
              display: "flex",
              alignItems: "center",
              gap: 24,
              background: fond,
              borderRadius: 40,
              boxShadow: "0 10px 30px rgba(0,0,0,0.3)",
              fontFamily: POLICE,
              opacity: opacite * Math.min(1, entree * 1.5),
              transform: `scale(${echelle})`,
            }}
          >
            <div style={{ flex: "none", width: 84, height: 84, borderRadius: "50%", background: revele && estBonne ? BLANC : couleur, color: revele && estBonne ? VERT : BLANC, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 900, fontSize: 48 }}>
              {revele && estBonne ? (
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke={VERT} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 12.5l5 5L20 6.5" />
                </svg>
              ) : (
                LETTRES[i]
              )}
            </div>
            <div style={{ fontWeight: 700, fontSize: texte.length > 34 ? 36 : 42, lineHeight: 1.1, color: couleurTexte }}>{texte}</div>
          </div>
        );
      })}
    </>
  );
};
