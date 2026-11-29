import { Easing, interpolate } from "remotion";
import type { DirectionRelais } from "./tenues";

export const DUREE_RELAIS = 40;
export const IMPACT_RELAIS = 12;
const FIN_RESSORT = IMPACT_RELAIS + 16;

export const REPOS_PIGEON = { x: 42, y: 1255 };

export interface PositionPigeon {
  x: number;
  y: number;
  rotation: number;
  echelleX: number;
  echelleY: number;
  opacite: number;
}

const borne = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const entre = (frame: number, de: number, a: number, v0: number, v1: number, easing?: (t: number) => number) =>
  interpolate(frame, [de, a], [v0, v1], { ...borne, easing });

// Écrasement à l'impact, puis retour à la forme normale : donne du poids au choc.
function ecrasement(frame: number, horizontal: boolean): { sx: number; sy: number } {
  const t = entre(frame, IMPACT_RELAIS, FIN_RESSORT, 1, 0, Easing.out(Easing.cubic));
  const force = frame < IMPACT_RELAIS ? 0 : t;
  return horizontal ? { sx: 1 + 0.18 * force, sy: 1 - 0.14 * force } : { sx: 1 + 0.22 * force, sy: 1 - 0.3 * force };
}

export function trajectoireNouveau(direction: DirectionRelais, frame: number, repos = REPOS_PIGEON): PositionPigeon {
  const retour = Easing.out(Easing.back(2.2));
  const course = Easing.in(Easing.quad);
  const arrive = frame >= IMPACT_RELAIS;
  let x = repos.x;
  let y = repos.y;
  let rotation = 0;
  let miroir = 1;
  let ecr = { sx: 1, sy: 1 };

  if (direction === "gauche") {
    x = arrive ? entre(frame, IMPACT_RELAIS, FIN_RESSORT, repos.x - 40, repos.x, retour) : entre(frame, 0, IMPACT_RELAIS, -430, repos.x - 40, course);
    y = repos.y - (frame < IMPACT_RELAIS ? Math.abs(Math.sin(frame * 0.95)) * 20 : 0);
    rotation = frame < IMPACT_RELAIS ? 9 : entre(frame, IMPACT_RELAIS, FIN_RESSORT, 9, 0);
    ecr = ecrasement(frame, true);
  } else if (direction === "droite") {
    x = arrive ? entre(frame, IMPACT_RELAIS, FIN_RESSORT, repos.x + 40, repos.x, retour) : entre(frame, 0, IMPACT_RELAIS, 1320, repos.x + 40, course);
    y = repos.y - (frame < IMPACT_RELAIS ? Math.abs(Math.sin(frame * 0.95)) * 20 : 0);
    rotation = frame < IMPACT_RELAIS ? -9 : entre(frame, IMPACT_RELAIS, FIN_RESSORT, -9, 0);
    miroir = frame < IMPACT_RELAIS + 3 ? -1 : 1;
    ecr = ecrasement(frame, true);
  } else if (direction === "haut") {
    y = arrive ? entre(frame, IMPACT_RELAIS, FIN_RESSORT, repos.y - 30, repos.y, retour) : entre(frame, 0, IMPACT_RELAIS, -470, repos.y - 30, Easing.in(Easing.cubic));
    rotation = frame < IMPACT_RELAIS ? entre(frame, 0, IMPACT_RELAIS, 18, 0) : 0;
    ecr = ecrasement(frame, false);
  } else {
    y = arrive ? entre(frame, IMPACT_RELAIS, FIN_RESSORT, repos.y - 70, repos.y, retour) : entre(frame, 0, IMPACT_RELAIS, 2050, repos.y - 70, Easing.out(Easing.quad));
    ecr = frame < IMPACT_RELAIS ? { sx: 0.9, sy: 1.12 } : ecrasement(frame, false);
  }

  return { x, y, rotation, echelleX: ecr.sx * miroir, echelleY: ecr.sy, opacite: 1 };
}

// L'ancien pigeon encaisse le choc puis est éjecté dans la direction opposée à l'arrivée du nouveau.
export function trajectoireAncien(direction: DirectionRelais, frame: number, cote: 1 | -1 = 1, repos = REPOS_PIGEON): PositionPigeon {
  if (frame < IMPACT_RELAIS) {
    const recul = entre(frame, 0, IMPACT_RELAIS, 0, 1);
    return { x: repos.x, y: repos.y, rotation: direction === "droite" ? 5 * recul : -5 * recul, echelleX: 1, echelleY: 1, opacite: 1 };
  }
  const p = entre(frame, IMPACT_RELAIS, DUREE_RELAIS, 0, 1, Easing.in(Easing.quad));
  const fini = frame >= DUREE_RELAIS;
  const arc = Math.sin(p * Math.PI);

  if (direction === "gauche") {
    return { x: repos.x + p * 1350, y: repos.y - arc * 260, rotation: p * 720, echelleX: 1, echelleY: 1, opacite: fini ? 0 : 1 };
  }
  if (direction === "droite") {
    return { x: repos.x - p * 700, y: repos.y - arc * 260, rotation: -p * 600, echelleX: 1, echelleY: 1, opacite: fini ? 0 : 1 };
  }
  if (direction === "haut") {
    const aplati = entre(frame, IMPACT_RELAIS, IMPACT_RELAIS + 5, 0, 1) * (1 - entre(frame, IMPACT_RELAIS + 5, IMPACT_RELAIS + 10, 0, 1));
    return {
      x: repos.x + cote * p * 1350,
      y: repos.y + 40 * aplati - arc * 150,
      rotation: cote * p * 540,
      echelleX: 1 + 0.3 * aplati,
      echelleY: 1 - 0.5 * aplati,
      opacite: fini ? 0 : 1,
    };
  }
  return { x: repos.x + cote * p * 160, y: repos.y - p * 2100, rotation: cote * p * 900, echelleX: 1 - p * 0.3, echelleY: 1 - p * 0.3, opacite: fini ? 0 : 1 };
}

export const MOT_IMPACT: Record<DirectionRelais, string> = { gauche: "BAM !", droite: "BAM !", haut: "POUF !", bas: "ZOUM !" };
