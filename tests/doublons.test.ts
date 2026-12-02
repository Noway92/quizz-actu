import { describe, expect, it } from "vitest";
import { estChronique, jetonsDe, ressembleA } from "../src/quiz/doublons.js";
import { choisirSujets, estEligible, type Candidat } from "../src/quiz/selection.js";

const MAINTENANT = Date.parse("2026-12-02T08:00:00Z");
const chapo = "Un chapô suffisamment long pour servir de base à une question de quiz sur l'actualité du jour.";

let compteur = 0;
const sujet = (titre: string, categorie = "france", nombreSources = 3): Candidat => {
  const id = ++compteur;
  return {
    id,
    cle: `s-${id}`,
    titre,
    categorie,
    nombreSources,
    derniereUtilisation: null,
    articles: [{ source: "franceinfo", titre, chapo, url: `https://exemple.fr/${id}`, collecteLe: "2026-12-02T05:00:00Z" }],
  };
};

const proches = (a: string, b: string) => ressembleA(a, [jetonsDe(b)]);

describe("questions qui parlent de la même actualité", () => {
  it("repère les doublons vus en vrai (pandas, Marchand, tirage de la Coupe de France)", () => {
    expect(
      proches("Quels sont les noms des deux pandas chinois qui arriveront au zoo de Beauval en janvier 2027 ?", "Dans quel zoo français le nouveau couple de pandas chinois arrivera-t-il en janvier 2027 ?"),
    ).toBe(true);
    expect(
      proches("Combien de titres mondiaux Léon Marchand a-t-il remportés au total ?", "De combien de secondes Léon Marchand a-t-il battu son propre record du monde du 200 m 4 nages ?"),
    ).toBe(true);
    expect(
      proches("À quelle date a lieu le tirage au sort des 32es de finale de la Coupe de France ?", "Combien d'équipes participent au tirage des 32es de finale de la Coupe de France ?"),
    ).toBe(true);
  });

  it("laisse passer des questions sans rapport, même avec des mots génériques en commun", () => {
    expect(proches("Combien de pandas chinois le zoo de Beauval accueillera-t-il ?", "Quelle entreprise dirige Jensen Huang ?")).toBe(false);
    expect(proches("Dans quel pays les voitures électriques ont-elles atteint 47 % des immatriculations ?", "Quel est le prix du nouveau ticket unique pour voyager en RER ?")).toBe(false);
    expect(proches("Combien de fois la France a-t-elle gagné en 2026 ?", "Quel pays a gagné en 2026 la finale ?")).toBe(false);
  });
});

describe("chroniques et revues d'actu", () => {
  it("reconnaît les chroniques qui mélangent plusieurs actus", () => {
    expect(estChronique("À suivre Loïc de la Mornais : le quart d'heure américain du mardi 1er décembre")).toBe(true);
    expect(estChronique("À suivre Loïc de la Mornais : un nouveau rideau de fer entre l'Estonie et la Russie ?")).toBe(true);
    expect(estChronique("Revue de presse du lundi")).toBe(true);
    expect(estChronique("Léon Marchand pulvérise le record du monde du 200 m 4 nages")).toBe(false);
    expect(estChronique("Le Marineland d'Antibes mis en demeure de cesser la détention de ses cétacés")).toBe(false);
  });

  it("écarte un sujet de chronique de la sélection", () => {
    expect(estEligible(sujet("À suivre Loïc de la Mornais : le quart d'heure américain"), MAINTENANT)).toBe(false);
    expect(estEligible(sujet("Le Marineland d'Antibes mis en demeure"), MAINTENANT)).toBe(true);
  });
});

describe("sélection sans répétition", () => {
  const autres = Array.from({ length: 14 }, (_, i) => sujet(`Dossier mot${i}`, i % 3 === 0 ? "monde" : "france", 2));

  it("écarte un sujet proche d'une question posée les jours précédents", () => {
    const pandas = sujet("Arrivée de deux nouveaux pandas chinois au zoo de Beauval en janvier 2027", "monde", 9);
    const { retenus, reserve } = choisirSujets([pandas, ...autres], MAINTENANT);
    expect(retenus).toContain(pandas);
    const dejaPoses = ["Quels sont les noms des deux pandas chinois qui arriveront au zoo de Beauval ? Pandas de Beauval"];
    const apres = choisirSujets([pandas, ...autres], MAINTENANT, dejaPoses);
    expect(apres.retenus).not.toContain(pandas);
    expect(apres.reserve).not.toContain(pandas);
    expect(reserve.length).toBeGreaterThan(0);
  });

  it("ne retient pas deux sujets qui parlent de la même actu", () => {
    const a = sujet("Léon Marchand pulvérise le record du monde du 200 m 4 nages", "sport", 9);
    const b = sujet("Les chiffres du record du monde de Léon Marchand", "sport", 8);
    const { retenus } = choisirSujets([a, b, ...autres], MAINTENANT);
    expect(retenus).toContain(a);
    expect(retenus).not.toContain(b);
  });

  it("complète quand même jusqu'à 10 sujets s'il n'y a presque que des sujets proches", () => {
    const serie = Array.from({ length: 12 }, (_, i) => sujet(`Grève des contrôleurs aériens épisode ${i}`, "france", 5));
    const { retenus } = choisirSujets(serie, MAINTENANT);
    expect(retenus).toHaveLength(10);
  });
});
