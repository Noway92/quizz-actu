import { Img, interpolate, random, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { LARGEUR_UTILE, MARGE_GAUCHE, NOMS_CATEGORIES, POLICE } from "../theme";
import { ENCRE, styleCarte } from "../styles-carte";
import { MascotteDeCategorie } from "./MascotteDeCategorie";

const LETTRES = ["A", "B", "C", "D"];
const HAUT_CARTE = 148;
const HAUTEUR_CARTE = 1110;
const FRAMES_SORTIE = 7;
const FRAMES_FRAPPE_MIN = 16;
const PART_LECTURE_FRAPPE = 0.8;

// Pose de chaque carte tirée au hasard (mais fixe d'un rendu à l'autre) : inclinaison modérée, léger décalage.
type Pose = { angle: number; x: number; y: number };
const pose = (graine: string): Pose => {
  const signe = random(`${graine}-s`) < 0.5 ? -1 : 1;
  return { angle: signe * (1.2 + random(`${graine}-a`) * 1.6), x: (random(`${graine}-x`) - 0.5) * 44, y: (random(`${graine}-y`) - 0.5) * 24 };
};
const poseCarte = (i: number) => pose(`carte-${i}`);
// La carte du dessous est celle de la question suivante : elle part de là pour venir devant.
const poseOmbre = (i: number): Pose => {
  const p = pose(`ombre-${i}`);
  return { angle: -Math.sign(poseCarte(i).angle) * (2.8 + random(`ombre-r-${i}`) * 1.8), x: p.x * 1.5, y: 22 + Math.abs(p.y) * 1.1 };
};

// Micro-impulsion visuelle brève (~10 frames) pour casser la monotonie toutes les 3-4 s.
const microZoom = (frame: number, instant: number, amplitude = 0.022) => {
  const dt = frame - instant;
  if (dt < 0 || dt > 12) return 0;
  return Math.sin((dt / 12) * Math.PI) * amplitude;
};

type Props = {
  numero: number;
  total: number;
  categorie: string;
  difficulte: number;
  texte: string;
  choix: string[];
  debutChoix: number[];
  debutVoix: number;
  dureeVoix: number;
  debutChrono: number;
  bonne: number;
  revele: boolean;
  debutRevelation: number;
  duree: number;
  image?: string;
  couleur: string;
  editionSpeciale?: boolean;
};

export const CarteQuiz = ({
  numero,
  total,
  categorie,
  difficulte,
  texte,
  choix,
  debutChoix,
  debutVoix,
  dureeVoix,
  debutChrono,
  bonne,
  revele,
  debutRevelation,
  duree,
  image,
  couleur,
  editionSpeciale = false,
}: Props) => {
  const s = styleCarte(couleur);
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const i = numero - 1;
  const estExpert = numero >= 8 || difficulte >= 3;
  const moi = poseCarte(i);
  const ombre = poseOmbre(i);
  const depart = i === 0 ? { angle: 12, x: 1250, y: 0 } : poseOmbre(i - 1);
  const entree = spring({ frame, fps, config: { damping: 16, stiffness: 135, mass: 0.85 } });
  const sortie = interpolate(frame, [duree - FRAMES_SORTIE, duree], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const mix = (a: number, b: number) => interpolate(entree, [0, 1], [a, b]);
  const x = mix(depart.x, moi.x) - sortie * 1250;
  const y = mix(depart.y, moi.y);
  const angle = mix(depart.angle, moi.angle) - sortie * 9 + Math.sin(frame / 36) * 0.45;
  const impulsion =
    microZoom(frame, debutChoix[0] ?? -100, 0.016) +
    microZoom(frame, debutChrono, 0.022) +
    microZoom(frame, debutRevelation, 0.028);
  const echelle = (i === 0 ? 1 : mix(0.96, 1)) + impulsion;
  const tailleTexte = texte.length <= 70 ? 52 : texte.length <= 110 ? 46 : 41;

  // Effet dépêche salle de rédaction : le texte se tape au rythme de la voix et finit un peu avant la fin de la lecture.
  const finFrappe = Math.max(2 + FRAMES_FRAPPE_MIN, debutVoix + Math.round(dureeVoix * PART_LECTURE_FRAPPE));
  const progressionFrappe = interpolate(frame, [2, finFrappe], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const nbCaracteres = Math.max(1, Math.ceil(texte.length * progressionFrappe));
  const texteAffiche = texte.slice(0, nbCaracteres);
  const frappeEnCours = progressionFrappe < 1;

  // Ken Burns fluide et déterministe sur la photo (+ option léger défloutage progressif sur certaines questions difficiles).
  const progDuree = Math.min(1, frame / Math.max(1, duree));
  const sensPan = numero % 2 === 0 ? 1 : -1;
  const kenZoom = interpolate(progDuree, [0, 1], [1.02, 1.13]);
  const kenX = interpolate(progDuree, [0, 1], [-14 * sensPan, 14 * sensPan]);
  const kenY = interpolate(progDuree, [0, 1], [numero % 3 === 0 ? -8 : 6, numero % 3 === 0 ? 8 : -6]);
  const avecDevoilement = Boolean(image) && difficulte >= 2 && numero % 3 === 0;
  const flouImage = avecDevoilement
    ? interpolate(frame, [debutChrono, debutRevelation], [4.5, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })
    : 0;

  const popBadge = spring({ frame: Math.max(0, frame - 4), fps, config: { damping: 11, stiffness: 180 } });
  const couleurOmbreFond = editionSpeciale ? "#ef4444" : estExpert ? "#f97316" : s.ombreFond;

  return (
    <>
      {editionSpeciale ? (
        <div
          style={{
            position: "absolute",
            top: 84,
            left: MARGE_GAUCHE,
            width: LARGEUR_UTILE,
            height: 48,
            background: "#dc2626",
            border: `4px solid ${ENCRE}`,
            boxShadow: `6px 6px 0 ${ENCRE}`,
            borderRadius: 12,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 16,
            fontFamily: POLICE,
            fontWeight: 900,
            fontSize: 27,
            letterSpacing: 2,
            color: "#ffffff",
            zIndex: 5,
          }}
        >
          <span>● FLASH INFO</span>
          <span style={{ opacity: 0.7 }}>·</span>
          <span>ÉDITION SPÉCIALE</span>
        </div>
      ) : null}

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
          background: couleurOmbreFond,
          transform: `translate(${ombre.x}px, ${ombre.y}px) rotate(${ombre.angle}deg) scale(0.96)`,
          opacity: 0.92,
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
        <div style={{ width: "100%", height: "100%", boxSizing: "border-box", borderRadius: 56 - s.carteEpaisseur, background: s.carteFond, padding: "26px 34px 14px", display: "flex", flexDirection: "column", fontFamily: POLICE, position: "relative" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontWeight: 900, fontSize: 33, letterSpacing: 1 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
              <span style={{ color: s.texte }}>QUESTION {numero}/{total}</span>
              <span
                style={{
                  fontSize: 20,
                  fontWeight: 900,
                  letterSpacing: 1.2,
                  color: "#7c2d12",
                  border: "3px solid #7c2d12",
                  borderRadius: 8,
                  padding: "3px 10px",
                  transform: "rotate(-2.5deg)",
                  opacity: 0.85,
                }}
              >
                DÉPÊCHE #{numero}
              </span>
            </div>
            <span style={{ color: s.accent }}>{NOMS_CATEGORIES[categorie] ?? categorie.toUpperCase()}</span>
          </div>

          <div style={{ position: "relative", marginTop: 18, height: 325, flex: "none", borderRadius: 26, overflow: "hidden", background: s.accent, display: "flex", alignItems: "center", justifyContent: "center" }}>
            {image ? (
              <Img
                src={staticFile(image)}
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                  transform: `scale(${kenZoom}) translate(${kenX}px, ${kenY}px)`,
                  filter: flouImage > 0.1 ? `blur(${flouImage.toFixed(1)}px)` : undefined,
                }}
              />
            ) : (
              <MascotteDeCategorie categorie={categorie} />
            )}

            {estExpert ? (
              <div
                style={{
                  position: "absolute",
                  top: 16,
                  right: 16,
                  background: numero === total ? "#dc2626" : "#ea580c",
                  color: "#fff",
                  fontWeight: 900,
                  fontSize: 26,
                  letterSpacing: 1.5,
                  padding: "8px 18px",
                  borderRadius: 12,
                  border: `4px solid ${ENCRE}`,
                  boxShadow: `5px 5px 0 ${ENCRE}`,
                  transform: `rotate(3deg) scale(${popBadge})`,
                }}
              >
                {numero === total ? "QUESTION PIÈGE" : "NIVEAU EXPERT"}
              </div>
            ) : null}
          </div>

          <div style={{ marginTop: 20, height: 196, flex: "none", display: "flex", alignItems: "center", fontWeight: 900, fontSize: tailleTexte, lineHeight: 1.12, color: s.texte }}>
            <span>
              {texteAffiche}
              {frappeEnCours ? <span style={{ color: s.accent, marginLeft: 3 }}>▌</span> : null}
            </span>
          </div>

          <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
            {choix.map((t, idx) => {
              const apparition = spring({ frame: frame - debutChoix[idx], fps, config: { damping: 14, stiffness: 175 } });
              const estBonne = idx === bonne;
              const apres = revele ? spring({ frame: frame - debutRevelation, fps, config: { damping: 9, stiffness: 195 } }) : 0;
              const opacite = frame < debutChoix[idx] ? 0 : revele && !estBonne ? interpolate(apres, [0, 1], [1, 0.3]) : Math.min(1, apparition * 1.5);
              const vert = revele && estBonne;
              return (
                <div
                  key={idx}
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
                      LETTRES[idx]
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
