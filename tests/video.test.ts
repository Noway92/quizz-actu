import { describe, expect, it } from "vitest";
import { calculerMinutage, FPS, progressionChrono, secondesCritiques } from "../video/minutage";
import { choisirPosePigeon, choisirScenette, RANGS_REDACTION } from "../video/scenettes";
import type { DonneesVideo } from "../video/types";
import { texteLecture, texteReponse } from "../src/voix/textes";

const audio = (duree: number) => ({ fichier: "x.wav", duree });
const question = (lecture: number, reponse: number) => ({
  question: "Q ?", choix: ["a", "b", "c", "d"], bonneReponse: 1, explication: "e", categorie: "sport", difficulte: 1,
  audioLecture: audio(lecture), audioReponse: audio(reponse),
});
const donnees = (n: number): DonneesVideo => ({
  date: "2026-11-17", couleurs: {}, audioIntro: audio(4), audioOutro: audio(5), dureeChrono: 5, musique: null,
  questions: Array.from({ length: n }, () => question(4, 2)),
});

describe("minutage", () => {
  it("enchaîne intro, questions et outro sans trou", () => {
    const m = calculerMinutage(donnees(3));
    expect(m.intro.debut).toBe(0);
    expect(m.questions[0].debut).toBe(m.intro.duree);
    expect(m.questions[1].debut).toBe(m.questions[0].debut + m.questions[0].duree);
    expect(m.outro.debut).toBe(m.questions[2].debut + m.questions[2].duree);
    expect(m.total).toBe(m.outro.debut + m.outro.duree);
  });

  it("place voix, choix un par un, chrono de 5 s puis révélation", () => {
    const [q] = calculerMinutage(donnees(1)).questions;
    expect(q.debutVoix).toBeGreaterThan(0);
    expect(q.debutChoix).toHaveLength(4);
    expect([...q.debutChoix].sort((a, b) => a - b)).toEqual(q.debutChoix);
    expect(q.debutChoix[0]).toBeGreaterThanOrEqual(q.debutVoix + 4 * FPS);
    expect(q.debutChrono).toBeGreaterThan(q.debutChoix[3]);
    expect(q.debutRevelation - q.debutChrono).toBe(5 * FPS);
    expect(q.debutVoixReponse).toBeGreaterThan(q.debutRevelation);
    expect(q.duree).toBeGreaterThan(q.debutRevelation + 3 * FPS);
  });

  it("allonge la lecture quand la voix est plus longue", () => {
    const court = calculerMinutage({ ...donnees(1), questions: [question(2, 2)] }).questions[0].duree;
    const long = calculerMinutage({ ...donnees(1), questions: [question(8, 2)] }).questions[0].duree;
    expect(long - court).toBe(6 * FPS);
  });

  it("donne une vidéo de 10 questions entre 2 et 3 minutes", () => {
    const m = calculerMinutage(donnees(10));
    expect(m.total / FPS).toBeGreaterThan(120);
    expect(m.total / FPS).toBeLessThan(200);
  });
});

describe("textes à dire", () => {
  it("écrit les numéros en lettres et annonce la lettre de la réponse", () => {
    expect(texteLecture(3, "Quel pays ?")).toContain("Troisième question.");
    expect(texteLecture(6, "Quel pays ?")).toContain("Sixième question.");
    expect(texteLecture(10, "Q ?")).toContain("Dixième et dernière question !");
    expect(texteReponse(1, "L'Australie")).toContain("Réponse B !");
  });
});

describe("chrono de 3 secondes", () => {
  it("garde le premier tic normal puis 2 tics aigus", () => {
    expect(secondesCritiques(3)).toBe(2);
    expect(secondesCritiques(5)).toBe(3);
  });

  it("passe du vert au rouge sur la durée", () => {
    expect([0, 1, 2].map((k) => progressionChrono(k, 3))).toEqual([0, 0.5, 1]);
    expect([0, 1, 2, 3, 4].map((k) => progressionChrono(k, 5))).toEqual([0, 0.25, 0.5, 0.75, 1]);
  });

  it("raccourcit la question de 2 s quand le chrono passe de 5 à 3", () => {
    const base = donnees(1);
    const a = calculerMinutage({ ...base, dureeChrono: 5 }).questions[0].duree;
    const b = calculerMinutage({ ...base, dureeChrono: 3 }).questions[0].duree;
    expect(a - b).toBe(2 * FPS);
  });

  it("planifie l'intervention audio reporter après la réponse quand présente", () => {
    const base = donnees(1);
    const sans = calculerMinutage(base).questions[0];
    const avec = calculerMinutage({
      ...base,
      questions: [{ ...base.questions[0], audioReporter: audio(2.5) }],
    }).questions[0];
    expect(sans.debutVoixReporter).toBeUndefined();
    expect(avec.debutVoixReporter).toBeGreaterThan(avec.debutVoixReponse);
    expect(avec.duree).toBeGreaterThan(sans.duree);
  });
});

describe("scénettes du Pigeon et grille des rangs", () => {
  it("choisit renverse-insolite pour insolite et relais-duo seulement quand le plan le demande", () => {
    expect(choisirScenette({ index: 4, categorie: "insolite", difficulte: 2 })).toBe("renverse-insolite");
    expect(choisirScenette({ index: 2, categorie: "tech", difficulte: 1, relais: true })).toBe("relais-duo");
    expect(choisirScenette({ index: 2, categorie: "tech", difficulte: 1 })).not.toBe("relais-duo");
  });

  it("adapte la pose du Pigeon selon le chrono critique et le mode reporter", () => {
    expect(choisirPosePigeon({ scenette: "classique-agrandi", categorie: "sport", enChrono: true, enChronoCritique: true, revele: false, voixEnCours: false, estReporter: false, index: 0 })).toBe("stresse");
    expect(choisirPosePigeon({ scenette: "classique-agrandi", categorie: "sport", enChrono: false, enChronoCritique: false, revele: true, voixEnCours: true, estReporter: true, index: 0 })).toBe("parle");
    expect(RANGS_REDACTION).toHaveLength(4);
    expect(RANGS_REDACTION[3].titre).toBe("Rédac' chef");
  });
});

describe("intro mur de liège", () => {
  it("donne la même variante pour une même date et en change d'un jour à l'autre", async () => {
    const { choisirVarianteMur } = await import("../video/composants/IntroMurLiege");
    expect(choisirVarianteMur("2026-12-02")).toEqual(choisirVarianteMur("2026-12-02"));
    const jours = Array.from({ length: 14 }, (_, i) => JSON.stringify(choisirVarianteMur(`2026-12-${String(i + 1).padStart(2, "0")}`)));
    expect(new Set(jours).size).toBeGreaterThanOrEqual(8);
  });
});
