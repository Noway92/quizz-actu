import { describe, expect, it } from "vitest";
import { licenceAcceptee, licenceExigeCredit, revelerReponse, sansBalises, titrePertinent } from "../src/visuels/regles.js";

describe("licences d'images", () => {
  it("accepte les licences libres", () => {
    for (const l of ["CC BY-SA 4.0", "CC BY 2.0", "CC0", "Public domain", "Attribution", "PD-textlogo"]) expect(licenceAcceptee(l), l).toBe(true);
  });
  it("refuse les licences restrictives ou inconnues", () => {
    for (const l of ["CC BY-NC 4.0", "CC BY-ND 2.0", "Fair use", "", undefined]) expect(licenceAcceptee(l), String(l)).toBe(false);
  });
  it("exige un crédit pour CC BY mais pas pour CC0", () => {
    expect(licenceExigeCredit("CC BY-SA 4.0")).toBe(true);
    expect(licenceExigeCredit("CC0")).toBe(false);
  });
});

describe("l'image ne doit pas donner la réponse", () => {
  const choix = ["EssilorLuxottica", "LVMH", "TotalEnergies", "Airbus"];
  it("détecte un sujet égal ou contenu dans un choix", () => {
    expect(revelerReponse("EssilorLuxottica", choix)).toBe(true);
    expect(revelerReponse("Airbus A320", choix)).toBe(true);
    expect(revelerReponse("lvmh", choix)).toBe(true);
  });
  it("laisse passer un sujet sans rapport avec les choix", () => {
    expect(revelerReponse("CAC 40", choix)).toBe(false);
    expect(revelerReponse("Lunettes", choix)).toBe(false);
  });
});

describe("pertinence de la page trouvée", () => {
  it("exige un mot commun avec le sujet", () => {
    expect(titrePertinent("Arthur Fils", "Arthur Fils")).toBe(true);
    expect(titrePertinent("National Security Agency", "National Security Agency")).toBe(true);
    expect(titrePertinent("Arthur Fils", "Fils (famille)")).toBe(true);
    expect(titrePertinent("Anthropic", "Anthropologie")).toBe(false);
  });
});

describe("métadonnées Commons", () => {
  it("retire le HTML d'un nom d'auteur", () => {
    expect(sansBalises('<a href="x">Jean &amp; Marie</a>  Dupont')).toBe("Jean & Marie Dupont");
  });
});
