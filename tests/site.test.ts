import { describe, expect, it } from "vitest";
import { comparerDefi, decoderDefi, encoderDefi } from "../site/lib/defi";
import {
  enregistrerBooster,
  enregistrerPartieProfil,
  equiperAccessoire,
  exporterProfil,
  gradeDuJoueur,
  importerProfil,
  lireProfil,
  PROFIL_VIDE,
  tirerBooster,
  type QuestionPourBooster,
} from "../site/lib/profil";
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

describe("profil et garde-robe", () => {
  it("migre une ancienne progression localStorage et résiste au JSON cassé", () => {
    const ancien = JSON.stringify({ serie: 3, meilleurScore: 10, dernierJour: "2026-11-27", scores: { "2026-11-27": 10 } });
    const migre = lireProfil(null, ancien);
    expect(migre.serie).toBe(3);
    expect(migre.accessoiresDebloques).toContain("crayon");
    expect(migre.accessoiresDebloques).toContain("medaille");
    expect(lireProfil("invalide")).toEqual(PROFIL_VIDE);
  });

  it("débloque les accessoires par catégorie, sans-faute et événement", () => {
    const questions = [
      { categorie: "sport" },
      { categorie: "sport" },
      { categorie: "sport" },
    ];
    const { profil, nouveauxAccessoires } = enregistrerPartieProfil(
      PROFIL_VIDE,
      "2026-12-20",
      questions,
      [true, true, true],
      "2026-12-20",
    );
    expect(nouveauxAccessoires).toEqual(expect.arrayContaining(["crayon", "medaille", "sifflet", "bonnet-noel"]));
    expect(profil.bonnesParCategorie.sport).toBe(3);
    expect(gradeDuJoueur(profil)).toBe("Pigiste");

    // Rejouer la même date ne compte pas deux fois les bonnes réponses par catégorie.
    const rejoue = enregistrerPartieProfil(profil, "2026-12-20", questions, [true, true, true], "2026-12-20");
    expect(rejoue.profil.bonnesParCategorie.sport).toBe(3);
  });

  it("respecte la limite de 2 accessoires et un seul par point d'accroche", () => {
    let p = { ...PROFIL_VIDE, accessoiresDebloques: ["beret", "bandeau", "sifflet", "crayon"] as typeof PROFIL_VIDE.accessoiresDebloques };
    p = equiperAccessoire(p, "beret");
    p = equiperAccessoire(p, "bandeau"); // même accroche "tete" : remplace le béret
    expect(p.accessoiresEquipes).toEqual(["bandeau"]);
    p = equiperAccessoire(p, "sifflet");
    expect(p.accessoiresEquipes).toEqual(["bandeau", "sifflet"]);
    p = equiperAccessoire(p, "crayon"); // limite de 2 : garde les 2 derniers
    expect(p.accessoiresEquipes).toEqual(["sifflet", "crayon"]);
    p = equiperAccessoire(p, "crayon"); // clic à nouveau : retire
    expect(p.accessoiresEquipes).toEqual(["sifflet"]);
    // Impossible d'équiper un accessoire verrouillé
    expect(equiperAccessoire(p, "medaille").accessoiresEquipes).toEqual(["sifflet"]);
  });

  it("exporte et importe un profil complet avec accents", () => {
    const original = {
      ...PROFIL_VIDE,
      pseudo: "Noé l'Éclair",
      serie: 4,
      meilleurScore: 9,
      accessoiresDebloques: ["crayon", "beret"] as typeof PROFIL_VIDE.accessoiresDebloques,
      accessoiresEquipes: ["beret"] as typeof PROFIL_VIDE.accessoiresEquipes,
    };
    const code = exporterProfil(original);
    expect(code.startsWith("QA1.")).toBe(true);
    const restaure = importerProfil(code);
    expect(restaure?.pseudo).toBe("Noé l'Éclair");
    expect(restaure?.accessoiresEquipes).toEqual(["beret"]);
    expect(importerProfil("mauvais-code")).toBeNull();
  });
});

describe("boosters Cartes Scoop", () => {
  const questions: QuestionPourBooster[] = Array.from({ length: 10 }, (_, i) => ({
    position: i + 1,
    texte: `Question ${i + 1}`,
    explication: `Explication ${i + 1}`,
    categorie: i % 2 === 0 ? "france" : "tech",
    image: null,
    sourceUrl: null,
  }));

  it("donne 3 cartes sur 8/10 avec rareté aléatoire (jamais garantie) incluant Épique et Holo", () => {
    const resultats = [true, true, true, true, true, true, true, false, false, true];
    const temps = [6, 6, 6, 6, 6, 6, 6, 15, 15, 4];
    const holo = tirerBooster("2026-11-28", questions, resultats, temps, () => 0.001);
    expect(holo).toHaveLength(3);
    expect(holo[holo.length - 1].rarete).toBe("holo");

    const epique = tirerBooster("2026-11-28", questions, resultats, temps, () => 0.01);
    expect(epique[epique.length - 1].rarete).toBe("epique");

    const commune = tirerBooster("2026-11-28", questions, resultats, temps, () => 0.99);
    expect(commune.every((c) => c.rarete === "commune")).toBe(true);
  });

  it("ne garantit pas Holo même sur 10/10 et empêche d'ouvrir deux fois la même date", () => {
    const cartes = tirerBooster("2026-11-28", questions, Array(10).fill(true), Array(10).fill(10), () => 0.99);
    expect(cartes).toHaveLength(3);
    expect(cartes.every((c) => c.rarete === "commune")).toBe(true);

    const p1 = enregistrerBooster(PROFIL_VIDE, "2026-11-28", cartes);
    expect(p1.cartes).toHaveLength(3);
    const p2 = enregistrerBooster(p1, "2026-11-28", cartes);
    expect(p2).toBe(p1);
  });
});

describe("duel par lien", () => {
  it("encode et décode un défi et départage au temps en cas d'égalité", () => {
    const code = encoderDefi({
      pseudo: "Alex",
      accessoires: ["beret", "loupe"],
      resultats: [true, false, true],
      temps: [4, 10, 5],
    });
    const defi = decoderDefi(code, 3);
    expect(defi).toEqual({
      pseudo: "Alex",
      accessoires: ["beret", "loupe"],
      resultats: [true, false, true],
      temps: [4, 10, 5],
    });
    expect(decoderDefi(code, 10)).toBeNull();
    expect(decoderDefi("cassé")).toBeNull();

    const egalitePlusRapide = comparerDefi([true, true, false], [3, 4, 5], defi!);
    expect(egalitePlusRapide.gagnant).toBe("moi");

    const defaite = comparerDefi([true, false, false], [2, 2, 2], defi!);
    expect(defaite.gagnant).toBe("adversaire");
  });
});
