import { describe, expect, it } from "vitest";
import { DUREE_RELAIS, IMPACT_RELAIS, REPOS_PIGEON, trajectoireAncien, trajectoireNouveau } from "../video/relais";
import type { DirectionRelais } from "../video/tenues";

const DIRECTIONS: DirectionRelais[] = ["gauche", "droite", "haut", "bas"];
const horsEcran = (x: number, y: number) => x < -320 || x > 1080 || y < -320 || y > 1920;

describe("relais entre deux pigeons", () => {
  it("le nouveau pigeon arrive de l'extérieur de l'écran et finit exactement au repos", () => {
    for (const d of DIRECTIONS) {
      const debut = trajectoireNouveau(d, 0);
      expect(horsEcran(debut.x, debut.y)).toBe(true);
      const fin = trajectoireNouveau(d, DUREE_RELAIS);
      expect(fin).toMatchObject({ x: REPOS_PIGEON.x, y: REPOS_PIGEON.y, rotation: 0, opacite: 1 });
      expect(Math.abs(fin.echelleX)).toBe(1);
      expect(fin.echelleY).toBe(1);
    }
  });

  it("vient bien de plusieurs directions", () => {
    expect(trajectoireNouveau("gauche", 0).x).toBeLessThan(0);
    expect(trajectoireNouveau("droite", 0).x).toBeGreaterThan(1080);
    expect(trajectoireNouveau("haut", 0).y).toBeLessThan(0);
    expect(trajectoireNouveau("bas", 0).y).toBeGreaterThan(1920);
  });

  it("l'ancien pigeon reste en place avant le choc puis sort de l'écran, dans la direction opposée", () => {
    for (const d of DIRECTIONS) {
      const avant = trajectoireAncien(d, IMPACT_RELAIS - 1);
      expect(avant.x).toBe(REPOS_PIGEON.x);
      expect(avant.y).toBe(REPOS_PIGEON.y);
      const fin = trajectoireAncien(d, DUREE_RELAIS);
      expect(fin.opacite).toBe(0);
      expect(horsEcran(fin.x, fin.y)).toBe(true);
    }
    expect(trajectoireAncien("gauche", DUREE_RELAIS).x).toBeGreaterThan(1080);
    expect(trajectoireAncien("droite", DUREE_RELAIS).x).toBeLessThan(0);
    expect(trajectoireAncien("bas", DUREE_RELAIS).y).toBeLessThan(0);
    expect(trajectoireAncien("haut", DUREE_RELAIS, -1).x).toBeLessThan(0);
    expect(trajectoireAncien("haut", DUREE_RELAIS, 1).x).toBeGreaterThan(1080);
  });

  it("écrase le pigeon à l'impact puis le remet en forme", () => {
    const choc = trajectoireNouveau("haut", IMPACT_RELAIS);
    expect(choc.echelleY).toBeLessThan(0.85);
    expect(choc.echelleX).toBeGreaterThan(1.1);
  });
});
