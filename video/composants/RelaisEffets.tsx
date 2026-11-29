import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { ENCRE } from "../styles-carte";
import { POLICE } from "../theme";
import { DUREE_RELAIS, IMPACT_RELAIS, MOT_IMPACT, REPOS_PIGEON, trajectoireNouveau } from "../relais";
import type { Relais } from "../tenues";

const CENTRE_IMPACT = { x: REPOS_PIGEON.x + 170, y: REPOS_PIGEON.y + 150 };
const borne = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const pointsEtoile = (branches: number, rayonExt: number, rayonInt: number) =>
  Array.from({ length: branches * 2 }, (_, i) => {
    const angle = (Math.PI * i) / branches - Math.PI / 2;
    const r = i % 2 === 0 ? rayonExt : rayonInt;
    return `${Math.cos(angle) * r},${Math.sin(angle) * r}`;
  }).join(" ");

const ETOILE = pointsEtoile(11, 150, 92);
const NUAGES = [
  { dx: -150, dy: 120, r: 46, retard: 0 },
  { dx: -60, dy: 150, r: 58, retard: 1 },
  { dx: 70, dy: 150, r: 54, retard: 2 },
  { dx: 160, dy: 118, r: 44, retard: 1 },
];

const TraitsVitesse = ({ direction, frame }: { direction: Relais["direction"]; frame: number }) => {
  if (frame >= IMPACT_RELAIS + 2) return null;
  const p = trajectoireNouveau(direction, frame);
  const opacite = interpolate(frame, [0, 3, IMPACT_RELAIS - 1, IMPACT_RELAIS + 2], [0, 0.9, 0.9, 0], borne);
  const centreX = p.x + 160;
  const centreY = p.y + 170;
  const horizontal = direction === "gauche" || direction === "droite";
  const sens = direction === "gauche" || direction === "haut" ? -1 : 1;
  return (
    <>
      {[-110, -55, 0, 55, 110].map((decalage, i) => (
        <div
          key={i}
          style={{
            position: "absolute",
            left: horizontal ? centreX + sens * (170 + (i % 2) * 40) - (sens < 0 ? 300 : 0) : centreX + decalage,
            top: horizontal ? centreY + decalage : centreY + sens * (170 + (i % 2) * 40) - (sens < 0 ? 300 : 0),
            width: horizontal ? 300 - (i % 2) * 70 : 9,
            height: horizontal ? 9 : 300 - (i % 2) * 70,
            borderRadius: 6,
            background: ENCRE,
            opacity: opacite * 0.55,
            zIndex: 2,
          }}
        />
      ))}
    </>
  );
};

export const RelaisEffets = ({ relais }: { relais: Relais }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (frame > DUREE_RELAIS + 14) return null;

  const choc = spring({ frame: frame - IMPACT_RELAIS, fps, config: { damping: 9, stiffness: 220 } });
  const opaciteChoc = interpolate(frame, [IMPACT_RELAIS, IMPACT_RELAIS + 2, IMPACT_RELAIS + 16], [0, 1, 0], borne);
  const bulle = spring({ frame: frame - 3, fps, config: { damping: 12, stiffness: 170 } });
  const opaciteBulle = interpolate(frame, [3, 6, IMPACT_RELAIS + 14, IMPACT_RELAIS + 22], [0, 1, 1, 0], borne);

  return (
    <>
      <TraitsVitesse direction={relais.direction} frame={frame} />

      {opaciteChoc > 0 ? (
        <svg
          width="400"
          height="400"
          viewBox="-200 -200 400 400"
          style={{
            position: "absolute",
            left: CENTRE_IMPACT.x - 200,
            top: CENTRE_IMPACT.y - 200,
            transform: `rotate(${(frame - IMPACT_RELAIS) * 2.2}deg) scale(${choc * 0.95})`,
            opacity: opaciteChoc,
            zIndex: 8,
            overflow: "visible",
          }}
        >
          <polygon points={ETOILE} fill="#ffd23f" stroke={ENCRE} strokeWidth="10" strokeLinejoin="round" />
          <g transform={`rotate(${-(frame - IMPACT_RELAIS) * 2.2})`}>
            <text x="0" y="22" textAnchor="middle" fontFamily={POLICE} fontWeight={900} fontSize="68" fill={ENCRE} transform="rotate(-8)">
              {MOT_IMPACT[relais.direction]}
            </text>
          </g>
        </svg>
      ) : null}

      {relais.direction === "haut" || relais.direction === "bas"
        ? NUAGES.map((n, i) => {
            const t = interpolate(frame, [IMPACT_RELAIS + n.retard, IMPACT_RELAIS + 16 + n.retard], [0, 1], borne);
            if (t <= 0) return null;
            return (
              <div
                key={i}
                style={{
                  position: "absolute",
                  left: CENTRE_IMPACT.x + n.dx * (0.6 + t * 0.7) - n.r * (0.5 + t),
                  top: CENTRE_IMPACT.y + n.dy - t * 50 - n.r * (0.5 + t),
                  width: n.r * (1 + 2 * t),
                  height: n.r * (1 + 2 * t),
                  borderRadius: "50%",
                  background: "#fffdf7",
                  border: `5px solid ${ENCRE}`,
                  opacity: (1 - t) * 0.95,
                  zIndex: 1,
                }}
              />
            );
          })
        : null}

      {opaciteBulle > 0 ? (
        <div
          style={{
            position: "absolute",
            left: 330,
            top: 1318,
            transform: `scale(${bulle}) rotate(-3deg)`,
            transformOrigin: "left center",
            opacity: opaciteBulle,
            background: "#fff",
            border: `6px solid ${ENCRE}`,
            borderRadius: 26,
            boxShadow: `6px 6px 0 ${ENCRE}`,
            padding: "10px 24px",
            fontFamily: POLICE,
            fontWeight: 900,
            fontSize: 42,
            color: ENCRE,
            whiteSpace: "nowrap",
            zIndex: 9,
          }}
        >
          {relais.replique}
        </div>
      ) : null}
    </>
  );
};
