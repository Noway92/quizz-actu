const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];

export const dateLongue = (iso: string) => {
  const [a, m, j] = iso.split("-").map(Number);
  return `${j === 1 ? "1er" : j} ${MOIS[m - 1]} ${a}`;
};

export const texteDePartage = (date: string, resultats: boolean[], adresse?: string) => {
  const score = resultats.filter(Boolean).length;
  const cases = resultats.map((ok) => (ok ? "🟩" : "🟥")).join("");
  return [`Quiz Actu du ${dateLongue(date)} : ${score}/${resultats.length}`, cases, adresse].filter(Boolean).join("\n");
};

export interface Progression {
  serie: number;
  meilleurScore: number;
  dernierJour: string | null;
  scores: Record<string, number>;
}

export const PROGRESSION_VIDE: Progression = { serie: 0, meilleurScore: 0, dernierJour: null, scores: {} };

const veille = (iso: string) => {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - 1);
  return d.toISOString().slice(0, 10);
};

// La série compte les quiz du jour joués des jours consécutifs ; rejouer une archive ne la change pas.
export function enregistrerPartie(p: Progression, date: string, score: number, aujourdhui: string): Progression {
  if (date in p.scores) return p;
  const scores = { ...p.scores, [date]: score };
  const meilleurScore = Math.max(p.meilleurScore, score);
  if (date !== aujourdhui) return { ...p, scores, meilleurScore };
  const serie = p.dernierJour === veille(date) ? p.serie + 1 : 1;
  return { serie, meilleurScore, dernierJour: date, scores };
}

export function lireProgression(brut: string | null): Progression {
  try {
    const p = JSON.parse(brut ?? "") as Partial<Progression>;
    return {
      serie: Number(p.serie) || 0,
      meilleurScore: Number(p.meilleurScore) || 0,
      dernierJour: typeof p.dernierJour === "string" ? p.dernierJour : null,
      scores: p.scores && typeof p.scores === "object" ? p.scores : {},
    };
  } catch {
    return PROGRESSION_VIDE;
  }
}
