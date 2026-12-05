import type { CSSProperties } from "react";
import type { Accessoire } from "../../config/tenues";
import { Pigeon, type PosePigeon } from "./Pigeon";

export type EtatMascotte = PosePigeon;

export const Mascotte = ({ x, y, taille = 200, etat, ouverture, tenue, tenueStable, decoupePapier = false, style }: {
  x: number;
  y: number;
  taille?: number;
  etat: EtatMascotte;
  ouverture?: number;
  tenue?: Accessoire[];
  tenueStable?: Accessoire[];
  decoupePapier?: boolean;
  style?: CSSProperties;
}) => (
  <Pigeon
    pose={etat}
    taille={taille}
    ouverture={ouverture}
    accessoires={tenue}
    accessoiresStables={tenueStable}
    decoupePapier={decoupePapier}
    style={{ position: "absolute", left: x, top: y, overflow: "visible", ...style }}
  />
);
