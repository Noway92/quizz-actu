import { ACCROCHES, MAX_ACCESSOIRES, type Accessoire } from "../../config/tenues";
import { depuisBase64Url, nettoyerPseudo, versBase64Url } from "./profil";

export interface Defi {
  pseudo: string;
  accessoires: Accessoire[];
  resultats: boolean[];
  temps: number[];
}

export interface ComparaisonDefi {
  monScore: number;
  scoreAdversaire: number;
  monTemps: number;
  tempsAdversaire: number;
  gagnant: "moi" | "adversaire" | "egalite";
}

const SET_ACCESSOIRES = new Set<string>(Object.keys(ACCROCHES));

export function encoderDefi(defi: Defi): string {
  const payload = {
    n: nettoyerPseudo(defi.pseudo),
    a: defi.accessoires.slice(0, MAX_ACCESSOIRES),
    r: defi.resultats.map((ok) => (ok ? "1" : "0")).join(""),
    t: defi.temps.map((s) => Math.max(0, Math.min(99, Math.round(s)))),
  };
  return versBase64Url(JSON.stringify(payload));
}

export function decoderDefi(code: string | null | undefined, nbQuestions?: number): Defi | null {
  if (!code || code.length > 600) return null;
  try {
    const brut = JSON.parse(depuisBase64Url(code.trim())) as {
      n?: unknown;
      a?: unknown;
      r?: unknown;
      t?: unknown;
    };
    if (!brut || typeof brut !== "object" || typeof brut.r !== "string" || !/^[01]{1,30}$/.test(brut.r)) {
      return null;
    }
    const resultats = Array.from(brut.r, (c) => c === "1");
    if (nbQuestions !== undefined && resultats.length !== nbQuestions) return null;

    const temps = Array.isArray(brut.t) && brut.t.length === resultats.length
      ? brut.t.map((v) => {
          const n = Number(v);
          return Number.isFinite(n) ? Math.max(0, Math.min(99, Math.round(n))) : 0;
        })
      : resultats.map(() => 0);

    const accessoires = Array.isArray(brut.a)
      ? brut.a.filter((x): x is Accessoire => typeof x === "string" && SET_ACCESSOIRES.has(x)).slice(0, MAX_ACCESSOIRES)
      : [];

    return {
      pseudo: typeof brut.n === "string" ? nettoyerPseudo(brut.n) : "Un ami",
      accessoires,
      resultats,
      temps,
    };
  } catch {
    return null;
  }
}

export function comparerDefi(
  mesResultats: boolean[],
  mesTemps: number[],
  adversaire: Defi,
): ComparaisonDefi {
  const monScore = mesResultats.filter(Boolean).length;
  const scoreAdversaire = adversaire.resultats.filter(Boolean).length;
  const monTemps = mesTemps.reduce((acc, v) => acc + v, 0);
  const tempsAdversaire = adversaire.temps.reduce((acc, v) => acc + v, 0);

  let gagnant: "moi" | "adversaire" | "egalite" = "egalite";
  if (monScore > scoreAdversaire) {
    gagnant = "moi";
  } else if (monScore < scoreAdversaire) {
    gagnant = "adversaire";
  } else if (monTemps > 0 && tempsAdversaire > 0) {
    if (monTemps < tempsAdversaire) gagnant = "moi";
    else if (monTemps > tempsAdversaire) gagnant = "adversaire";
  }

  return { monScore, scoreAdversaire, monTemps, tempsAdversaire, gagnant };
}
