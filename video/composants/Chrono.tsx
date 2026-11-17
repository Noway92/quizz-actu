import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { progressionChrono, secondesCritiques } from "../minutage";
import { BLANC, contourTexte, ORANGE, POLICE, ROUGE, VERT } from "../theme";

export const CENTRE_X = 640;
export const CENTRE_Y = 1440;
const RAYON = 100;
const EPAISSEUR = 22;

export const Chrono = ({ duree }: { duree: number }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const ecoule = frame / fps;
  const restant = Math.max(0, duree - ecoule);
  const chiffre = Math.max(1, Math.ceil(restant));
  const position = progressionChrono(Math.min(Math.floor(ecoule), duree - 1), duree);
  const couleur = position < 0.4 ? VERT : position < 0.75 ? ORANGE : ROUGE;
  const dansLaSeconde = ecoule % 1;
  const pulsation = interpolate(dansLaSeconde, [0, 0.15, 1], [1.18, 1, 1], { extrapolateRight: "clamp" });
  const tremblement = chiffre <= secondesCritiques(duree) ? Math.sin(frame * 2.3) * 6 : 0;
  const circonference = 2 * Math.PI * RAYON;
  const apparition = interpolate(frame, [0, 8], [0, 1], { extrapolateRight: "clamp" });

  return (
    <div
      style={{
        position: "absolute",
        left: CENTRE_X - RAYON - EPAISSEUR,
        top: CENTRE_Y - RAYON - EPAISSEUR,
        width: (RAYON + EPAISSEUR) * 2,
        height: (RAYON + EPAISSEUR) * 2,
        transform: `translateX(${tremblement}px) scale(${pulsation * apparition})`,
        opacity: apparition,
      }}
    >
      <svg width="100%" height="100%" viewBox={`0 0 ${(RAYON + EPAISSEUR) * 2} ${(RAYON + EPAISSEUR) * 2}`} style={{ transform: "rotate(-90deg)" }}>
        <circle cx={RAYON + EPAISSEUR} cy={RAYON + EPAISSEUR} r={RAYON} fill="rgba(0,0,0,0.45)" stroke="rgba(255,255,255,0.25)" strokeWidth={EPAISSEUR} />
        <circle
          cx={RAYON + EPAISSEUR}
          cy={RAYON + EPAISSEUR}
          r={RAYON}
          fill="none"
          stroke={couleur}
          strokeWidth={EPAISSEUR}
          strokeLinecap="round"
          strokeDasharray={circonference}
          strokeDashoffset={circonference * (1 - restant / duree)}
        />
      </svg>
      <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: POLICE, fontWeight: 900, fontSize: 130, color: BLANC, textShadow: contourTexte }}>
        {chiffre}
      </div>
    </div>
  );
};
