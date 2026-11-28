import { describe, expect, it } from "vitest";
import { choisirTenue, evenementDuJour } from "../video/tenues";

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
