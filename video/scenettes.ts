import type { PosePigeon } from "./composants/Pigeon";

export type TypeScenette = "classique-agrandi" | "penche-cote" | "renverse-insolite" | "relais-duo" | "perche-postit";

export interface ContexteScenette {
  index: number;
  categorie: string;
  difficulte: number;
  relais?: boolean;
}

// Le relais (un pigeon en pousse un autre) est décidé par le plan de tenues : il n'a lieu que lorsque le chapeau change.
export function choisirScenette({ index, categorie, relais }: ContexteScenette): TypeScenette {
  if (relais) return "relais-duo";
  if (categorie === "insolite") return "renverse-insolite";
  const cycle: TypeScenette[] = ["classique-agrandi", "perche-postit", "penche-cote", "perche-postit", "renverse-insolite"];
  return cycle[index % cycle.length];
}

export interface EtatQuestionPigeon {
  scenette: TypeScenette;
  categorie: string;
  enChrono: boolean;
  enChronoCritique: boolean;
  revele: boolean;
  voixEnCours: boolean;
  estReporter: boolean;
  index: number;
}

export function choisirPosePigeon(e: EtatQuestionPigeon): PosePigeon {
  if (e.estReporter) return "parle";
  if (e.revele) {
    if (e.voixEnCours) return e.scenette === "perche-postit" ? "montre" : "parle";
    if (e.categorie === "insolite") return "surpris";
    return e.index % 2 === 0 ? "content" : "montre";
  }
  if (e.enChrono) {
    if (e.enChronoCritique) return "stresse";
    return e.scenette === "renverse-insolite" ? "renverse" : "reflechit";
  }
  if (e.scenette === "renverse-insolite") return "renverse";
  if (e.scenette === "penche-cote" && !e.voixEnCours) return "penche";
  if (e.voixEnCours) return "parle";
  return e.scenette === "penche-cote" ? "penche" : "neutre";
}

export const RANGS_REDACTION = [
  { score: "0 – 3", titre: "Stagiaire café", couleur: "#64748b" },
  { score: "4 – 6", titre: "Pigiste", couleur: "#f97316" },
  { score: "7 – 9", titre: "Grand Reporter", couleur: "#16a34a" },
  { score: "10 / 10", titre: "Rédac' chef", couleur: "#e8374b" },
] as const;
