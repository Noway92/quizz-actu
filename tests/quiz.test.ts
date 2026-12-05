import { describe, expect, it } from "vitest";
import { accrocheParDefaut, estAccrocheValide, resoudreAccroche } from "../src/quiz/accroche.js";
import { ordonnerQuiz } from "../src/quiz/composition.js";
import { citationPresente, estPolitique, estSensible, problemesQuestion } from "../src/quiz/filtres.js";
import { editionQuizSchema, questionSchema, verificationAcceptee, verificationAveugleAcceptee } from "../src/quiz/schema.js";
import { titreCoherent, verifierGroupe } from "../src/quiz/regroupement.js";
import { choisirSujets, cibleDifficulte, estEligible, estUniquementLocal, panierDe, preparerCandidatsTriage, type Candidat } from "../src/quiz/selection.js";

const MAINTENANT = Date.parse("2026-11-17T12:00:00Z");
const chapo = "Un chapô suffisamment long pour servir de base à une question de quiz sur l'actualité du jour.";

let compteur = 0;
const unique = (n: number) => `mot${n}`;
const sujet = (categorie: string, nombreSources: number, extra: Partial<Candidat> = {}): Candidat => {
  const id = ++compteur;
  return {
    id,
    cle: `sujet-${id}`,
    titre: `Dossier ${unique(id)}`,
    categorie,
    nombreSources,
    derniereUtilisation: null,
    articles: [{ source: "franceinfo", titre: `Titre ${id}`, chapo, url: `https://exemple.fr/${id}`, collecteLe: "2026-11-17T06:00:00Z" }],
    ...extra,
  };
};

describe("éligibilité", () => {
  it("écarte un sujet utilisé il y a moins de 7 jours, accepte après", () => {
    expect(estEligible(sujet("france", 3, { derniereUtilisation: "2026-11-14" }), MAINTENANT)).toBe(false);
    expect(estEligible(sujet("france", 3, { derniereUtilisation: "2026-11-09" }), MAINTENANT)).toBe(true);
  });

  it("écarte les sujets politiques", () => {
    expect(estEligible(sujet("politique", 5), MAINTENANT)).toBe(false);
    expect(estEligible(sujet("france", 5, { titre: "Réforme des retraites du Rassemblement national" }), MAINTENANT)).toBe(false);
  });

  it("écarte les sujets sensibles, périmés ou sans chapô", () => {
    expect(estEligible(sujet("monde", 4, { titre: "Un attentat fait 12 morts" }), MAINTENANT)).toBe(false);
    const vieux = sujet("france", 4);
    vieux.articles[0].collecteLe = "2026-11-10T06:00:00Z";
    expect(estEligible(vieux, MAINTENANT)).toBe(false);
    const sansChapo = sujet("france", 4);
    sansChapo.articles[0].chapo = "";
    expect(estEligible(sansChapo, MAINTENANT)).toBe(false);
  });
});

describe("sélection", () => {
  const candidats = [
    ...Array.from({ length: 10 }, (_, i) => sujet(["france", "economie", "sport", "culture", "tech"][i % 5], 10 - i)),
    ...Array.from({ length: 5 }, (_, i) => sujet("monde", 8 - i)),
    ...Array.from({ length: 3 }, (_, i) => sujet("insolite", 2 - (i % 2))),
  ];

  it("respecte les quotas, le maximum par catégorie et les 10 sujets", () => {
    const { retenus } = choisirSujets(candidats, MAINTENANT);
    expect(retenus).toHaveLength(10);
    const paniers = retenus.map((c) => panierDe(c.categorie));
    expect(paniers.filter((p) => p === "france")).toHaveLength(6);
    expect(paniers.filter((p) => p === "monde")).toHaveLength(3);
    expect(paniers.filter((p) => p === "insolite")).toHaveLength(1);
    for (const cat of ["france", "economie", "sport", "culture", "tech"]) {
      expect(retenus.filter((c) => c.categorie === cat).length).toBeLessThanOrEqual(2);
    }
  });

  it("prend d'abord les sujets les plus couverts et garde une réserve", () => {
    const { retenus, reserve } = choisirSujets(candidats, MAINTENANT);
    expect(retenus.some((c) => c.nombreSources === 10)).toBe(true);
    expect(reserve.length).toBeGreaterThan(0);
    expect(reserve.every((c) => !retenus.includes(c))).toBe(true);
  });

  it("répartit la difficulté 4 / 4 / 2, les plus couverts en premier", () => {
    const { retenus } = choisirSujets(candidats, MAINTENANT);
    const cibles = [...cibleDifficulte(retenus).values()];
    expect(cibles.filter((d) => d === 1)).toHaveLength(4);
    expect(cibles.filter((d) => d === 2)).toHaveLength(4);
    expect(cibles.filter((d) => d === 3)).toHaveLength(2);
  });

  it("privilégie les sujets jugés intéressants et pénalise les articles purement locaux", () => {
    const local = sujet("france", 1, {
      articles: [{ source: "franceinfo", titre: "Rapport local", chapo: chapo + chapo, url: "https://france3-regions.franceinfo.fr/corse/rapport-local-123.html", collecteLe: "2026-11-17T06:00:00Z" }],
    });
    const national = sujet("france", 1, {
      articles: [{ source: "franceinfo", titre: "Actu nationale", chapo, url: "https://www.francetvinfo.fr/societe/actu-nationale.html", collecteLe: "2026-11-17T06:00:00Z" }],
    });
    expect(estUniquementLocal(local)).toBe(true);
    expect(estUniquementLocal(national)).toBe(false);

    const ennuyeux = sujet("france", 4);
    const passionnant = sujet("culture", 2);
    const noteMoyen = sujet("france", 1);
    const nonNote = sujet("france", 5);
    const notes = new Map<number, number>([
      [ennuyeux.id, 1],
      [passionnant.id, 5],
      [noteMoyen.id, 3],
    ]);
    const base = Array.from({ length: 12 }, (_, i) => sujet(i < 8 ? "france" : "monde", 2));
    const { retenus } = choisirSujets([ennuyeux, nonNote, noteMoyen, passionnant, ...base], MAINTENANT, [], notes);
    expect(retenus).toContain(passionnant);
    expect(retenus).toContain(noteMoyen);
    expect(retenus).not.toContain(ennuyeux);
  });

  it("prépare un vivier équilibré pour le tri éditorial", () => {
    const vivier = preparerCandidatsTriage(candidats, MAINTENANT);
    expect(vivier.length).toBeGreaterThan(0);
    expect(vivier.length).toBeLessThanOrEqual(30);
    expect(vivier.some((c) => panierDe(c.categorie) === "monde")).toBe(true);
    expect(vivier.some((c) => panierDe(c.categorie) === "insolite")).toBe(true);
  });
});

describe("ordonnancement", () => {
  it("trie par difficulté croissante et évite deux catégories identiques de suite", () => {
    const entree = [
      { difficulte: 2, categorie: "sport" }, { difficulte: 1, categorie: "france" }, { difficulte: 1, categorie: "france" },
      { difficulte: 1, categorie: "monde" }, { difficulte: 3, categorie: "tech" }, { difficulte: 2, categorie: "sport" },
      { difficulte: 2, categorie: "culture" },
    ];
    const sortie = ordonnerQuiz(entree);
    expect(sortie.map((e) => e.difficulte)).toEqual([1, 1, 1, 2, 2, 2, 3]);
    expect(sortie[0].categorie).not.toBe(sortie[1].categorie);
  });
});

describe("filtres de contenu", () => {
  it("détecte les sujets sensibles", () => {
    expect(estSensible("Le procès du meurtre s'ouvre")).toBe(true);
    expect(estSensible("Le budget est voté à l'Assemblée")).toBe(false);
  });

  it("détecte la politique (partis, personnalités, élections)", () => {
    expect(estPolitique("Marine Le Pen présente son projet")).toBe(true);
    expect(estPolitique("Le RN propose une réforme")).toBe(true);
    expect(estPolitique("Élection présidentielle de 2027")).toBe(true);
    expect(estPolitique("Selfie avec Emmanuel Macron et son épouse")).toBe(true);
    expect(estPolitique("Arthur Fils remporte les Finales ATP")).toBe(false);
    expect(estPolitique("Le pont de Crimée a été touché")).toBe(false);
  });

  it("vérifie la citation malgré accents, casse et guillemets", () => {
    expect(citationPresente("l'État a annoncé  une hausse", "Hier, L’Etat a annoncé une hausse de 2 %.")).toBe(true);
    expect(citationPresente("phrase inventée par le modèle", "Hier, l'État a annoncé une hausse.")).toBe(false);
  });

  it("repère les choix en double, la réponse dans la question et « toutes les réponses »", () => {
    expect(problemesQuestion({ question: "Quel pays ?", choix: ["Italie", "Espagne", "Italie", "Grèce"], bonneReponse: 0 })).toContain("choix en double");
    expect(problemesQuestion({ question: "L'Australie accueille quoi ?", choix: ["L'Australie", "Chili", "Inde", "Chine"], bonneReponse: 0 })).toContain("la question contient la réponse");
    expect(problemesQuestion({ question: "Q ?", choix: ["Paris", "Lyon", "Toutes les réponses", "Nice"], bonneReponse: 0 })).toHaveLength(1);
    expect(problemesQuestion({ question: "Combien ?", choix: ["9 km", "19 km", "29 km", "39 km"], bonneReponse: 1 })).toContain("choix en suite régulière");
    expect(problemesQuestion({ question: "Combien ?", choix: ["3", "5", "6", "9"], bonneReponse: 2 })).toContain("choix numériques trop proches");
    expect(problemesQuestion({ question: "En quelle année ?", choix: ["2008", "2010", "2012", "2015"], bonneReponse: 1 })).toContain("choix numériques trop proches");
    expect(problemesQuestion({ question: "En quelle année ?", choix: ["1995", "2004", "2012", "2023"], bonneReponse: 1 })).toEqual([]);
    expect(problemesQuestion({ question: "Combien ?", choix: ["500 milliers", "2 millions", "50 millions", "500 millions"], bonneReponse: 1 })).toEqual([]);
    expect(problemesQuestion({ question: "Combien ?", choix: ["12 %", "19 %", "27 %", "44 %"], bonneReponse: 1 })).toEqual([]);
    expect(problemesQuestion({ question: "Quelle ville ?", choix: ["Paris", "Lyon", "Lille", "Nice"], bonneReponse: 1 })).toEqual([]);
    expect(problemesQuestion({ question: "Jusqu'à quelle date ?", choix: ["1er décembre", "12 décembre", "31 décembre", "15 janvier"], bonneReponse: 1 }, 1)).toContain("date exacte trop arbitraire");
    expect(problemesQuestion({ question: "Jusqu'à quelle date ?", choix: ["1er décembre", "12 décembre", "31 décembre", "15 janvier"], bonneReponse: 1 }, 3)).toContain("dates trop proches");
    expect(problemesQuestion({ question: "À quelle date ?", choix: ["15 janvier", "10 avril", "20 juillet", "25 octobre"], bonneReponse: 1 }, 3)).toEqual([]);
    expect(problemesQuestion({ question: "Combien de routiers sont au centre de cette histoire ?", choix: ["2", "5", "9", "15"], bonneReponse: 0 })).toContain("référence floue sans contexte");
    expect(problemesQuestion({ question: "Lequel de ces effets est observé sans smartphone à l'école ?", choix: ["Meilleure attention", "Note doublée", "Zéro devoirs", "Vacances plus longues"], bonneReponse: 0 })).toEqual([]);
  });
});

describe("schéma de question", () => {
  const base = {
    question: "Quel pays accueillera la Coupe du monde 2027 ?",
    choix: ["Australie", "Brésil", "Japon", "Canada"],
    bonneReponse: 0,
    explication: "L'Australie organise le tournoi.",
    citation: "L'Australie organisera la compétition en 2027.",
    categorie: "sport",
    difficulte: 2,
    motsCleImage: "rugby world cup",
    accessoires: ["sifflet"],
  };

  it("accepte une question valide", () => {
    expect(questionSchema.safeParse(base).success).toBe(true);
    expect(questionSchema.safeParse({ ...base, accessoires: [] }).success).toBe(true);
    expect(questionSchema.safeParse({ ...base, funFact: "C'est la première fois en 20 ans !" }).success).toBe(true);
  });

  it("valide une édition complète avec accroche et mode édition spéciale", () => {
    expect(editionQuizSchema.safeParse({ date: "2026-11-28", accroche: "10 défis actu pour briller au café !", editionSpeciale: true, questions: [base] }).success).toBe(true);
    expect(editionQuizSchema.safeParse({ date: "2026-11-28", questions: [base] }).success).toBe(true);
    expect(editionQuizSchema.safeParse({ date: "2026-11-28", accroche: "Tu fais combien aujourd'hui ?", questions: [base] }).success).toBe(false);
  });

  it("refuse 3 choix, une réponse hors bornes, des accessoires invalides et des caractères non latins", () => {
    expect(questionSchema.safeParse({ ...base, choix: ["a", "b", "c"] }).success).toBe(false);
    expect(questionSchema.safeParse({ ...base, bonneReponse: 4 }).success).toBe(false);
    expect(questionSchema.safeParse({ ...base, accessoires: ["inexistant"] }).success).toBe(false);
    expect(questionSchema.safeParse({ ...base, accessoires: ["sifflet", "bandeau", "loupe"] }).success).toBe(false);
    expect(questionSchema.safeParse({ ...base, explication: "Le ministre de l'Ense教学 a annoncé" }).success).toBe(false);
  });

  it("refuse les questions (> 100 car.) et les choix (> 35 car.) trop longs", () => {
    expect(questionSchema.safeParse({ ...base, question: "Q".repeat(101) }).success).toBe(false);
    expect(questionSchema.safeParse({ ...base, choix: ["A".repeat(36), "Brésil", "Japon", "Canada"] }).success).toBe(false);
  });

  it("n'accepte la vérification que si tout est bon", () => {
    const ok = { bonneReponseJuste: true, autresChoixFaux: true, neutre: true, ambigue: false, tropDifficile: false, sujetSensible: false, politique: false, raison: "" };
    expect(verificationAcceptee(ok)).toBe(true);
    expect(verificationAcceptee({ ...ok, ambigue: true })).toBe(false);
    expect(verificationAcceptee({ ...ok, tropDifficile: true })).toBe(false);
    expect(verificationAcceptee({ ...ok, sujetSensible: true })).toBe(false);
    expect(verificationAcceptee({ ...ok, politique: true })).toBe(false);
  });

  it("n'accepte la vérification à l'aveugle que si les 4 critères passent", () => {
    const ok = { comprehensibleSeule: true, interessante: true, formulationSimple: true, niveauAdapte: true, raison: "" };
    expect(verificationAveugleAcceptee(ok)).toBe(true);
    expect(verificationAveugleAcceptee({ ...ok, comprehensibleSeule: false })).toBe(false);
    expect(verificationAveugleAcceptee({ ...ok, interessante: false })).toBe(false);
    expect(verificationAveugleAcceptee({ ...ok, formulationSimple: false })).toBe(false);
    expect(verificationAveugleAcceptee({ ...ok, niveauAdapte: false })).toBe(false);
  });
});

describe("regroupement : garde-fous", () => {
  const art = (titre: string, chapo = "") => ({ titre, chapo });

  it("détache un article sans rapport avec son groupe", () => {
    const { gardes, detaches } = verifierGroupe([
      art("Zelensky salue la frappe sur le pont de Crimée"),
      art("L'Ukraine frappe le pont de Crimée, symbole de l'annexion"),
      art("Un chat retrouvé vivant sous les décombres à New York"),
    ]);
    expect(gardes).toHaveLength(2);
    expect(detaches[0].titre).toContain("chat");
  });

  it("détache tout un groupe qui n'a aucun lien interne", () => {
    const r = verifierGroupe([art("Réforme des retraites au Parlement"), art("Panneau solaire volé en Corse")]);
    expect(r.gardes).toHaveLength(0);
    expect(r.detaches).toHaveLength(2);
  });

  it("remplace un titre du modèle sans rapport avec les articles", () => {
    const membres = [art("Un chat retrouvé sous les décombres à New York")];
    expect(titreCoherent("Un panneau solaire volé en Corse-du-Sud", membres)).toBe(membres[0].titre);
    expect(titreCoherent("Chat retrouvé après l'effondrement à New York", membres)).toContain("Chat retrouvé");
  });
});

describe("accroche dynamique quotidienne", () => {
  it("refuse « Tu fais combien ? », la politique et les sujets sensibles", () => {
    expect(estAccrocheValide("Tu fais combien ?")).toBe(false);
    expect(estAccrocheValide("Alors, tu fais combien sur 10 ?")).toBe(false);
    expect(estAccrocheValide("Combien tu fais aujourd'hui ?")).toBe(false);
    expect(estAccrocheValide("Élection présidentielle : le quiz")).toBe(false);
    expect(estAccrocheValide("Un attentat secoue la capitale")).toBe(false);
    expect(estAccrocheValide("L'actu du jour en 10 défis chrono !")).toBe(true);
  });

  it("fournit un repli déterministe varié sans jamais utiliser « Tu fais combien ? »", () => {
    const a = resoudreAccroche(undefined, "2026-11-28");
    const b = resoudreAccroche("Tu fais combien ?", "2026-11-28");
    const c = resoudreAccroche("Un record fou en 10 questions !", "2026-11-28");
    expect(a).toBe(accrocheParDefaut("2026-11-28"));
    expect(b).toBe(a);
    expect(c).toBe("Un record fou en 10 questions !");
    expect(a.toLowerCase()).not.toContain("tu fais combien");
  });
});

describe("accroche d'ouverture", () => {
  it("part de « Non, tu n'as pas vraiment suivi l'actu cette semaine. » avec la relance « Prouve-moi le contraire. »", async () => {
    const { ACCROCHES_DEFAUT, BASE_ACCROCHE } = await import("../src/quiz/accroche.js");
    for (const a of ACCROCHES_DEFAUT) {
      expect(a.startsWith(BASE_ACCROCHE)).toBe(true);
      expect(estAccrocheValide(a)).toBe(true);
    }
    expect(accrocheParDefaut("2026-12-05")).toBe("Non, tu n'as pas vraiment suivi l'actu cette semaine. Prouve-moi le contraire.");
    expect(accrocheParDefaut("2026-12-05")).toBe(accrocheParDefaut("2026-12-05"));
  });
});
