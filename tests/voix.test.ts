import { describe, expect, it } from "vitest";
import { nombreEnLettres, ordinalEnLettres, preparerTexteOral } from "../src/voix/texte-oral";
import { fidelite } from "../src/voix/controle";
import { construireFiltrePigeonReporter, texteInterventionReporter } from "../src/voix/effet-pigeon";
import { textesIntro } from "../src/voix/textes";

describe("nombreEnLettres", () => {
  it.each([
    [0, "zéro"], [1, "un"], [16, "seize"], [21, "vingt et un"], [31, "trente et un"], [70, "soixante-dix"], [71, "soixante et onze"],
    [80, "quatre-vingts"], [81, "quatre-vingt-un"], [91, "quatre-vingt-onze"], [100, "cent"], [101, "cent un"], [200, "deux cents"],
    [280, "deux cent quatre-vingts"], [1000, "mille"], [2026, "deux mille vingt-six"], [80000, "quatre-vingt mille"],
    [200000, "deux cent mille"], [146000, "cent quarante-six mille"], [1500000, "un million cinq cent mille"], [3000000000, "trois milliards"],
  ])("%i → %s", (n, attendu) => {
    expect(nombreEnLettres(n)).toBe(attendu);
  });
});

describe("ordinalEnLettres", () => {
  it.each([[1, "premier"], [2, "deuxième"], [5, "cinquième"], [9, "neuvième"], [15, "quinzième"], [21, "vingt et unième"], [80, "quatre-vingtième"]])("%i → %s", (n, attendu) => {
    expect(ordinalEnLettres(n)).toBe(attendu);
  });
});

describe("preparerTexteOral", () => {
  it("lit pourcentages, décimaux, euros et grands nombres", () => {
    expect(preparerTexteOral("Une hausse de 2,5 % du salaire")).toBe("Une hausse de deux virgule cinq pour cent du salaire");
    expect(preparerTexteOral("Il gagne 7,5 millions d'euros")).toContain("sept virgule cinq millions");
    expect(preparerTexteOral("146 000 personnes")).toBe("cent quarante-six mille personnes");
    expect(preparerTexteOral("Plus de 500 000 manifestants")).toBe("Plus de cinq cent mille manifestants");
    expect(preparerTexteOral("Un budget de 3 M€")).toBe("Un budget de trois millions d'euros");
    expect(preparerTexteOral("Il paie 12 €")).toBe("Il paie douze euros");
    expect(preparerTexteOral("19 km de long")).toBe("dix-neuf kilomètres de long");
    expect(preparerTexteOral("2,05")).toBe("deux virgule zéro cinq");
  });

  it("lit les ordinaux, siècles romains et heures sans faux positifs", () => {
    expect(preparerTexteOral("le 1er décembre")).toBe("le premier décembre");
    expect(preparerTexteOral("au XVe siècle")).toBe("au quinzième siècle");
    expect(preparerTexteOral("la Ve République et le XXIe siècle")).toBe("la cinquième République et le vingt et unième siècle");
    expect(preparerTexteOral("Le 27 novembre, De Gaulle, Ce soir, Me voilà, Mère, Mer, Ver, Ire")).toBe(
      "Le vingt-sept novembre, De Gaulle, Ce soir, Me voilà, Mère, Mer, Ver, Ire",
    );
    expect(preparerTexteOral("à 14h30")).toBe("à quatorze heures trente");
    expect(preparerTexteOral("à 14h00 et 1h00")).toBe("à quatorze heures et une heure");
  });

  it("dit les décennies comme à l'oral", () => {
    expect(preparerTexteOral("dans les années 1950")).toBe("dans les années cinquante");
    expect(preparerTexteOral("les années 80")).toBe("les années quatre-vingt");
    expect(preparerTexteOral("en 1950")).toBe("en mille neuf cent cinquante");
    expect(preparerTexteOral("l'année 1980")).toBe("l'année mille neuf cent quatre-vingts");
  });

  it("gère les sigles sans tirets lents et le symbole &", () => {
    expect(preparerTexteOral("la SNCF, le BHV, le Paris FC et la NSA")).toBe("la SNCF, le BHV, le Paris FC et la N S A");
    expect(preparerTexteOral("la NASA et l'OTAN")).toBe("la NASA et l'OTAN");
    expect(preparerTexteOral("le CAC40")).toBe("le CAC quarante");
    expect(preparerTexteOral("l'agence S&P")).toBe("l'agence S et P");
  });

  it("applique les réécritures phonétiques configurées", () => {
    expect(preparerTexteOral("Nvidia annonce")).toBe("Ènvidia annonce");
  });
});

describe("fidélité de la transcription", () => {
  it("ne pénalise plus les chiffres ou les sigles écrits autrement", () => {
    const attendu = "Une hausse de 2,5 % pour la SNCF en 10 ans";
    const entendu = "Une hausse de deux virgule cinq pour cent pour la S-N-C-F en dix ans";
    expect(fidelite(attendu, entendu)).toBeGreaterThan(0.95);
  });

  it("tolère une graphie proche pour un nom propre", () => {
    expect(fidelite("Jo-Wilfried Tsonga", "Joe Wilfried, Tsonga.")).toBeGreaterThan(0.95);
  });

  it("détecte un texte avalé ou inventé", () => {
    expect(fidelite("Quel pays accueillera la Coupe du monde de rugby", "Quel pays la Coupe")).toBeLessThan(0.7);
  });
});

describe("effet audio Pigeon reporter", () => {
  it("construit un filtre ffmpeg avec pitch-shift léger, compensation de durée et passe-bande radio", () => {
    const filtre = construireFiltrePigeonReporter(24000, 2);
    expect(filtre).toContain("asetrate=");
    expect(filtre).toContain("aresample=24000");
    expect(filtre).toContain("atempo=");
    expect(filtre).toContain("highpass=f=280");
    expect(filtre).toContain("lowpass=f=4200");
    expect(filtre).toContain("loudnorm=");
  });

  it("déclenche une intervention reporter sur funFact, Q8 expert ou Q1 édition spéciale", () => {
    expect(texteInterventionReporter({ categorie: "insolite", difficulte: 2, funFact: "Un record vieux de 40 ans !" }, 4)).toBe("Un record vieux de 40 ans !");
    expect(texteInterventionReporter({ categorie: "tech", difficulte: 3 }, 8)).toContain("niveau expert");
    expect(texteInterventionReporter({ categorie: "france", difficulte: 1 }, 1, true)).toContain("Flash info");
    expect(texteInterventionReporter({ categorie: "france", difficulte: 1 }, 2, false)).toBeNull();
  });

  it("intègre l'accroche quotidienne et le préfixe édition spéciale dans l'intro", () => {
    expect(textesIntro("10 défis pour briller au café !")).toContain("10 défis pour briller au café !");
    expect(textesIntro("Grosse actu aujourd'hui !", true)).toContain("Flash info ! Édition spéciale !");
  });
});
