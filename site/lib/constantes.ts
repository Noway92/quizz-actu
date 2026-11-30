import type { Accessoire } from "../../config/tenues";

export type ModeJeu = "normal" | "survie";
export type RythmeNormal = "rapide" | "zen";

export interface OptionRythme {
  id: RythmeNormal;
  nom: string;
  secondes: number | null;
  description: string;
}

export const CHRONO_JOUR_SECONDES = 10;

// Le choix du rythme n'existe que pour les archives : le quiz du jour en mode normal est toujours à 10 s.
export const RYTHMES_NORMAL: OptionRythme[] = [
  { id: "rapide", nom: "10 s · Normal", secondes: CHRONO_JOUR_SECONDES, description: "Chrono standard" },
  { id: "zen", nom: "Zen", secondes: null, description: "Sans chrono" },
];

export const CHRONO_SURVIE_SECONDES = 6;

export const NOMS_CATEGORIES: Record<string, string> = {
  france: "France",
  monde: "Monde",
  sport: "Sport",
  tech: "Tech",
  culture: "Culture",
  insolite: "Insolite",
  economie: "Économie",
  politique: "Politique",
};

export const EMOJIS_CATEGORIES: Record<string, string> = {
  france: "🇫🇷",
  monde: "🌍",
  sport: "⚽",
  tech: "💻",
  culture: "🎭",
  insolite: "💡",
  economie: "📈",
  politique: "🏛️",
};

export interface PalierSerie {
  jours: number;
  titre: string;
  recompense: string;
  badge: string;
  bonusRarete: number;
  accessoire?: Accessoire;
}

export const PALIERS_SERIE: PalierSerie[] = [
  {
    jours: 3,
    titre: "Habitué",
    recompense: "Bonus rareté +5 % sur les boosters",
    badge: "🔥 3 j",
    bonusRarete: 0.05,
  },
  {
    jours: 7,
    titre: "Rédac' chef",
    recompense: "Casquette PRESSE + bonus rareté +8 %",
    badge: "⭐ 7 j",
    bonusRarete: 0.08,
    accessoire: "casquette",
  },
  {
    jours: 14,
    titre: "Pilier de la rédac'",
    recompense: "Bonus rareté +12 % sur les boosters",
    badge: "🏆 14 j",
    bonusRarete: 0.12,
  },
  {
    jours: 30,
    titre: "Légende de l'actu",
    recompense: "Médaille d'or + bonus rareté +18 %",
    badge: "👑 30 j",
    bonusRarete: 0.18,
    accessoire: "medaille",
  },
];

export function bonusRaretePourSerie(serie: number): number {
  let bonus = 0;
  for (const palier of PALIERS_SERIE) {
    if (serie >= palier.jours) bonus = palier.bonusRarete;
  }
  return bonus;
}
