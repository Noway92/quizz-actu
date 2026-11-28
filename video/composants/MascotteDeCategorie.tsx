import { Pigeon, type PosePigeon } from "./Pigeon";
import { choisirTenue } from "../tenues";

const POSE_PAR_CATEGORIE: Record<string, PosePigeon> = {
  sport: "content",
  culture: "reflechit",
  insolite: "surpris",
  tech: "montre",
};
const POSE_PAR_DEFAUT: PosePigeon = "neutre";

// Remplace la photo quand aucune image libre n'est trouvée : la mascotte sur le fond de la catégorie (couleur de la carte).
export const MascotteDeCategorie = ({ categorie }: { categorie: string }) => (
  <>
    <div style={{ position: "absolute", width: 420, height: 420, borderRadius: "50%", background: "rgba(255,255,255,0.28)", left: "50%", top: "50%", transform: "translate(-50%, -50%)" }} />
    <Pigeon pose={POSE_PAR_CATEGORIE[categorie] ?? POSE_PAR_DEFAUT} taille={340} accessoires={choisirTenue(undefined, categorie)} style={{ position: "relative" }} />
  </>
);
