import type { Accessoire } from "../../config/tenues";
import { Pigeon, type PosePigeon } from "./Pigeon";

export type EtatMascotte = PosePigeon;

export const Mascotte = ({ x, y, taille = 200, etat, ouverture, tenue }: {
  x: number; y: number; taille?: number; etat: EtatMascotte; ouverture?: number; tenue?: Accessoire[];
}) => (
  <Pigeon pose={etat} taille={taille} ouverture={ouverture} accessoires={tenue} style={{ position: "absolute", left: x, top: y, overflow: "visible" }} />
);
