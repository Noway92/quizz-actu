import type { CSSProperties } from "react";
import type { Accessoire } from "../../config/tenues";
import { Pigeon, type PosePigeon } from "./Pigeon";

export type EtatMascotte = PosePigeon;

export const Mascotte = ({ x, y, taille = 200, etat, ouverture, tenue, tenueStable, style }: {
  x: number;
  y: number;
  taille?: number;
  etat: EtatMascotte;
  ouverture?: number;
  tenue?: Accessoire[];
  tenueStable?: Accessoire[];
  style?: CSSProperties;
}) => (
  <Pigeon
    pose={etat}
    taille={taille}
    ouverture={ouverture}
    accessoires={tenue}
    accessoiresStables={tenueStable}
    style={{ position: "absolute", left: x, top: y, overflow: "visible", ...style }}
  />
);
