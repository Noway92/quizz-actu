import { describe, expect, it } from "vitest";
import { chapeauDominant, choisirTenue, evenementDuJour, planifierTenues, tenueDeLaQuestion } from "../video/tenues";

describe("choisirTenue", () => {
  it("donne la tenue de base sans événement ni catégorie équipée", () => {
    expect(choisirTenue("2026-11-27", "france")).toEqual([]);
    expect(choisirTenue("2026-11-27")).toEqual([]);
  });

  it("équipe selon la catégorie, au plus deux accessoires", () => {
    expect(choisirTenue("2026-11-27", "insolite")).toEqual(["chapeau-detective", "loupe"]);
    expect(choisirTenue("2026-11-27", "categorie-inconnue")).toEqual([]);
  });

  it("donne la priorité à l'événement et évite deux pièces au même point d'accroche", () => {
    expect(choisirTenue("2026-12-24", "culture")).toEqual(["bonnet-noel"]);
    expect(choisirTenue("2026-12-24", "insolite")).toEqual(["bonnet-noel", "loupe"]);
    expect(choisirTenue("2026-12-24", "sport")).toEqual(["bonnet-noel", "sifflet"]);
  });

  it("gère les périodes à cheval sur deux années et les dates uniques", () => {
    expect(evenementDuJour("2027-01-01")?.nom).toBe("Nouvel An");
    expect(evenementDuJour("2026-12-31")?.nom).toBe("Nouvel An");
    expect(evenementDuJour("2028-06-20")?.nom).toBe("Euro 2028");
    expect(evenementDuJour("2028-07-20")?.nom).toBe("JO de Los Angeles");
    expect(evenementDuJour("2032-07-20")).toBeUndefined();
  });

  it("applique les accessoires choisis pour la question avec repli et garde-fous", () => {
    expect(choisirTenue("2026-11-27", "tech", ["casque-astronaute", "loupe"])).toEqual(["casque-astronaute", "loupe"]);
    // Deux pièces sur la tête : seule la première est gardée.
    expect(choisirTenue("2026-11-27", "france", ["casque-astronaute", "beret"])).toEqual(["casque-astronaute"]);
    // Priorité à l'événement sur les accessoires de la question.
    expect(choisirTenue("2026-12-24", "tech", ["casque-astronaute", "parapluie"])).toEqual(["bonnet-noel", "parapluie"]);
    // Repli sur la catégorie si vide ou invalide.
    expect(choisirTenue("2026-11-27", "culture", [])).toEqual(["beret"]);
    expect(choisirTenue("2026-11-27", "culture", ["inconnu"])).toEqual(["beret"]);
  });
});

describe("planifierTenues", () => {
  const q = (categorie: string, accessoires?: string[]) => ({ categorie, accessoires });
  const quiz = [
    q("france", []),
    q("sport", ["bandeau"]),
    q("tech", ["casque-audio"]),
    q("tech", ["casque-audio"]),
    q("culture", ["beret"]),
    q("culture", ["beret"]),
    q("insolite", ["chapeau-detective"]),
    q("monde", ["globe"]),
  ];
  const quizLong = [
    q("france", []),
    q("france", []),
    q("sport", ["bandeau"]),
    q("sport", ["bandeau"]),
    q("sport", ["bandeau"]),
    q("tech", ["casque-audio"]),
    q("tech", ["casque-audio"]),
    q("tech", ["casque-audio"]),
    q("insolite", ["chapeau-detective"]),
    q("insolite", ["chapeau-detective"]),
  ];

  it("le chapeau de base vient de la catégorie dominante (à égalité, la première apparue)", () => {
    expect(chapeauDominant(quizLong)).toBe("bandeau");
    expect(chapeauDominant(quiz)).toBe("casque-audio");
    // France et Monde n'ont pas de chapeau : on passe à la catégorie suivante, puis à la casquette en dernier recours.
    expect(chapeauDominant([q("france"), q("france"), q("tech")])).toBe("casque-audio");
    expect(chapeauDominant([q("france"), q("monde"), q("economie")])).toBe("casquette");
    expect(chapeauDominant([])).toBe("casquette");
  });

  it("ne change de chapeau qu'au relais, avec un écart et un maximum", () => {
    const plan = planifierTenues("2026-11-29", quizLong);
    expect(plan.base).toEqual(["bandeau"]);
    expect(plan.chapeaux).toEqual(["bandeau", "bandeau", "bandeau", "bandeau", "bandeau", "casque-audio", "casque-audio", "casque-audio", "chapeau-detective", "chapeau-detective"]);
    expect(plan.relais.map((r, i) => (r ? i : -1)).filter((i) => i >= 0)).toEqual([5, 8]);
    expect(plan.relais[5]?.direction).not.toBe(plan.relais[8]?.direction);
  });

  it("pas de relais quand le chapeau voulu est déjà porté", () => {
    const plan = planifierTenues("2026-11-29", quiz);
    expect(plan.base).toEqual(["casque-audio"]);
    expect(plan.chapeaux.slice(0, 4)).toEqual(["casque-audio", "casque-audio", "casque-audio", "casque-audio"]);
    expect(plan.relais.map((r, i) => (r ? i : -1)).filter((i) => i >= 0)).toEqual([4]);
  });

  it("limite à deux relais même si les catégories changent tout le temps", () => {
    const beaucoup = ["sport", "tech", "culture", "insolite", "sport", "tech", "culture", "insolite", "sport", "tech"].map((c, i) =>
      q(c, [["bandeau", "casque-audio", "beret", "chapeau-detective"][i % 4]]),
    );
    const plan = planifierTenues("2026-11-29", beaucoup);
    expect(plan.relais.filter(Boolean).length).toBeLessThanOrEqual(2);
  });

  it("les objets suivent la question, jamais un chapeau, et peuvent être absents", () => {
    const plan = planifierTenues("2026-11-29", quiz);
    expect(plan.objets).toEqual([null, null, null, null, null, null, null, "globe"]);
    expect(tenueDeLaQuestion(plan, 7)).toEqual(["beret", "globe"]);
    expect(tenueDeLaQuestion(plan, 0)).toEqual(["casque-audio"]);
  });

  it("un événement avec chapeau le garde toute la vidéo, sans relais", () => {
    const plan = planifierTenues("2026-12-24", quiz);
    expect(plan.base).toEqual(["bonnet-noel"]);
    expect(new Set(plan.chapeaux)).toEqual(new Set(["bonnet-noel"]));
    expect(plan.relais.every((r) => r === null)).toBe(true);
    expect(plan.objets[7]).toBe("globe");
  });

  it("un événement sans chapeau occupe la 2ᵉ place : plus d'objet ce jour-là", () => {
    const plan = planifierTenues("2027-02-14", quiz);
    expect(plan.base).toEqual(["casque-audio", "coeur"]);
    expect(plan.objets.every((o) => o === null)).toBe(true);
  });

  it("n'utilise pas un chapeau saisonnier hors de son événement", () => {
    const plan = planifierTenues("2026-11-29", [q("sport", ["bandeau"]), q("france", ["bonnet-noel"]), q("france", ["bonnet-noel"]), q("tech", ["chapeau-sorciere"])]);
    expect(new Set(plan.chapeaux)).toEqual(new Set(["bandeau"]));
    expect(plan.relais.every((r) => r === null)).toBe(true);
  });

  it("retombe sur la catégorie pour un ancien quiz sans liste d'accessoires", () => {
    const plan = planifierTenues("2026-11-29", [q("france"), q("france"), q("tech"), q("monde")].map((x) => ({ categorie: x.categorie })));
    expect(plan.base).toEqual(["casque-audio"]);
    expect(plan.chapeaux[2]).toBe("casque-audio");
    expect(plan.objets[3]).toBe("globe");
  });
});
