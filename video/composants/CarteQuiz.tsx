import { Img, interpolate, random, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { LARGEUR_UTILE, MARGE_GAUCHE, NOMS_CATEGORIES, POLICE } from "../theme";
import { styleCarte } from "../styles-carte";
import { MascotteDeCategorie } from "./MascotteDeCategorie";

const LETTRES = ["A", "B", "C", "D"];
const HAUT_CARTE = 150;
const HAUTEUR_CARTE = 1120;
const FRAMES_SORTIE = 8;


// Pose de chaque carte tirée au hasard (mais fixe d'un rendu à l'autre) : inclinaison modérée, léger décalage.
type Pose = { angle: number; x: number; y: number };
const pose = (graine: string): Pose => {
  const signe = random(`${graine}-s`) < 0.5 ? -1 : 1;
  return { angle: signe * (1.2 + random(`${graine}-a`) * 1.8), x: (random(`${graine}-x`) - 0.5) * 50, y: (random(`${graine}-y`) - 0.5) * 30 };
};
const poseCarte = (i: number) => pose(`carte-${i}`);
// La carte du dessous est celle de la question suivante : elle part de là pour venir devant.
const poseOmbre = (i: number): Pose => {
  const p = pose(`ombre-${i}`);
  return { angle: -Math.sign(poseCarte(i).angle) * (3 + random(`ombre-r-${i}`) * 2), x: p.x * 1.6, y: 24 + Math.abs(p.y) * 1.2 };
};

type Props = {
  numero: number;
  total: number;
  categorie: string;
  texte: string;
  choix: string[];
  debutChoix: number[];
  bonne: number;
  revele: boolean;
  debutRevelation: number;
  duree: number;
  image?: string;
  couleur: string;
};

export const CarteQuiz = ({ numero, total, categorie, texte, choix, debutChoix, bonne, revele, debutRevelation, duree, image, couleur }: Props) => {
  const s = styleCarte(couleur);
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const i = numero - 1;
  const moi = poseCarte(i);
  const ombre = poseOmbre(i);
  const depart = i === 0 ? { angle: 12, x: 1250, y: 0 } : poseOmbre(i - 1);
  const entree = spring({ frame, fps, config: { damping: 16, stiffness: 120, mass: 0.9 } });
  const sortie = interpolate(frame, [duree - FRAMES_SORTIE, duree], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const mix = (a: number, b: number) => interpolate(entree, [0, 1], [a, b]);
  const x = mix(depart.x, moi.x) - sortie * 1250;
  const y = mix(depart.y, moi.y);
  const angle = mix(depart.angle, moi.angle) - sortie * 9 + Math.sin(frame / 38) * 0.5;
  const echelle = i === 0 ? 1 : mix(0.96, 1);
  const tailleTexte = texte.length <= 70 ? 54 : texte.length <= 110 ? 48 : 42;

  return (
    <>
      <div
        style={{
          position: "absolute",
          top: HAUT_CARTE,
          left: MARGE_GAUCHE,
          width: LARGEUR_UTILE,
          height: HAUTEUR_CARTE,
          boxSizing: "border-box",
          borderRadius: 56,
          border: `8px solid ${s.carteBordure}`,
          background: s.ombreFond,
          transform: `translate(${ombre.x}px, ${ombre.y}px) rotate(${ombre.angle}deg) scale(0.96)`,
          opacity: 0.9,
        }}
      />
      <div
        style={{
          position: "absolute",
          top: HAUT_CARTE,
          left: MARGE_GAUCHE,
          width: LARGEUR_UTILE,
          height: HAUTEUR_CARTE,
          boxSizing: "border-box",
          padding: s.carteEpaisseur,
          borderRadius: 56,
          background: s.carteBordure,
          boxShadow: s.carteOmbre,
          transform: `translate(${x}px, ${y}px) rotate(${angle}deg) scale(${echelle})`,
        }}
      >
        <div style={{ width: "100%", height: "100%", boxSizing: "border-box", borderRadius: 56 - s.carteEpaisseur, background: s.carteFond, padding: "30px 34px 14px", display: "flex", flexDirection: "column", fontFamily: POLICE }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontWeight: 900, fontSize: 34, letterSpacing: 1 }}>
            <span style={{ color: s.texte }}>QUESTION {numero}/{total}</span>
            <span style={{ color: s.accent }}>{NOMS_CATEGORIES[categorie] ?? categorie.toUpperCase()}</span>
          </div>

          <div style={{ position: "relative", marginTop: 22, height: 330, flex: "none", borderRadius: 26, overflow: "hidden", background: s.accent, display: "flex", alignItems: "center", justifyContent: "center" }}>
            {image ? (
              <Img src={staticFile(image)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            ) : (
              <MascotteDeCategorie categorie={categorie} />
            )}
          </div>

          <div style={{ marginTop: 24, height: 200, flex: "none", display: "flex", alignItems: "center", fontWeight: 900, fontSize: tailleTexte, lineHeight: 1.12, color: s.texte }}>{texte}</div>

          <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
            {choix.map((t, i) => {
              const apparition = spring({ frame: frame - debutChoix[i], fps, config: { damping: 14, stiffness: 170 } });
              const estBonne = i === bonne;
              const apres = revele ? spring({ frame: frame - debutRevelation, fps, config: { damping: 9, stiffness: 190 } }) : 0;
              const opacite = frame < debutChoix[i] ? 0 : revele && !estBonne ? interpolate(apres, [0, 1], [1, 0.3]) : Math.min(1, apparition * 1.5);
              const vert = revele && estBonne;
              return (
                <div
                  key={i}
                  style={{
                    flex: 1,
                    display: "flex",
                    alignItems: "center",
                    gap: 22,
                    borderTop: `4px solid ${vert ? s.vert : s.texte}`,
                    background: vert ? `color-mix(in srgb, ${s.vert} ${28 * apres}%, transparent)` : "transparent",
                    borderRadius: vert ? 14 : 0,
                    padding: "0 14px",
                    opacity: opacite,
                    transform: `translateX(${interpolate(apparition, [0, 1], [-40, 0])}px) scale(${vert ? 1 + 0.03 * apres : 1})`,
                    color: s.texte,
                  }}
                >
                  <span style={{ flex: "none", width: 64, fontWeight: 900, fontSize: 44, color: vert ? s.vert : s.accent }}>
                    {vert ? (
                      <svg width="46" height="46" viewBox="0 0 24 24" fill="none" stroke={s.vert} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M4 12.5l5 5L20 6.5" />
                      </svg>
                    ) : (
                      LETTRES[i]
                    )}
                  </span>
                  <span style={{ fontWeight: 700, fontSize: t.length > 34 ? 35 : 40, lineHeight: 1.1 }}>{t}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
};
