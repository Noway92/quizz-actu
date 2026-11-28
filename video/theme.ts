import { loadFont } from "@remotion/fonts";
import { staticFile } from "remotion";

export const POLICE = "'Roboto', system-ui, -apple-system, 'Segoe UI', sans-serif";
export const NOIR = "#0b1020";
export const BLANC = "#ffffff";
export const VERT = "#22c55e";
export const ORANGE = "#f97316";
export const ROUGE = "#ef4444";

export const NOMS_CATEGORIES: Record<string, string> = {
  france: "FRANCE",
  monde: "MONDE",
  sport: "SPORT",
  tech: "TECH",
  culture: "CULTURE",
  insolite: "INSOLITE",
  economie: "ÉCONOMIE",
  politique: "POLITIQUE",
};

// Zones sûres TikTok : rien d'important dans les 20 % du bas ni sur la bande de droite.
export const MARGE_GAUCHE = 60;
export const MARGE_DROITE = 130;
export const LARGEUR_UTILE = 1080 - MARGE_GAUCHE - MARGE_DROITE;

export const chargerPolices = () =>
  Promise.all([
    loadFont({ family: "Roboto", url: staticFile("polices/Roboto-Medium.ttf"), weight: "500" }),
    loadFont({ family: "Roboto", url: staticFile("polices/Roboto-Bold.ttf"), weight: "700" }),
    loadFont({ family: "Roboto", url: staticFile("polices/Roboto-Black.ttf"), weight: "900" }),
  ]);

export const contourTexte = "0 4px 0 rgba(0,0,0,0.35), 0 0 24px rgba(0,0,0,0.35)";
