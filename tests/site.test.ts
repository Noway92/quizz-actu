import { describe, expect, it } from "vitest";
import { enregistrerPartie, lireProgression, PROGRESSION_VIDE, texteDePartage } from "../site/lib/score";

describe("texteDePartage", () => {
  it("donne le score et une case par question", () => {
    expect(texteDePartage("2026-11-01", [true, false, true], "https://quiz.exemple.fr")).toBe(
      "Quiz Actu du 1er novembre 2026 : 2/3\n🟩🟥🟩\nhttps://quiz.exemple.fr",
    );
  });
});

describe("enregistrerPartie", () => {
  it("allonge la série les jours consécutifs et la remet à 1 après un trou", () => {
    let p = enregistrerPartie(PROGRESSION_VIDE, "2026-11-26", 6, "2026-11-26");
    p = enregistrerPartie(p, "2026-11-27", 8, "2026-11-27");
    expect(p.serie).toBe(2);
    expect(p.meilleurScore).toBe(8);
    expect(enregistrerPartie(p, "2026-11-29", 3, "2026-11-29").serie).toBe(1);
  });

  it("ne compte pas une archive ni une partie rejouée", () => {
    const p = enregistrerPartie(PROGRESSION_VIDE, "2026-11-27", 5, "2026-11-27");
    expect(enregistrerPartie(p, "2026-11-20", 9, "2026-11-27").serie).toBe(1);
    expect(enregistrerPartie(p, "2026-11-27", 10, "2026-11-27")).toBe(p);
  });

  it("résiste à un stockage abîmé", () => {
    expect(lireProgression("pas du json")).toEqual(PROGRESSION_VIDE);
    expect(lireProgression(null)).toEqual(PROGRESSION_VIDE);
  });
});
