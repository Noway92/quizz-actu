import { Img, staticFile, useCurrentFrame } from "remotion";

// Provisoire : en attendant les poses dessinées à l'étape 5, deux variantes du pigeon se partagent les catégories.
const POSE_PAR_CATEGORIE: Record<string, string> = {
  culture: "pigeon-casquette.svg",
  insolite: "pigeon-casquette.svg",
};
const POSE_PAR_DEFAUT = "pigeon.svg";

// Remplace la photo quand aucune image libre n'est trouvée : la mascotte sur le fond de la catégorie (couleur de la carte).
export const MascotteDeCategorie = ({ categorie }: { categorie: string }) => {
  const frame = useCurrentFrame();
  const fichier = POSE_PAR_CATEGORIE[categorie] ?? POSE_PAR_DEFAUT;
  return (
    <>
      <div style={{ position: "absolute", width: 420, height: 420, borderRadius: "50%", background: "rgba(255,255,255,0.28)", left: "50%", top: "50%", transform: "translate(-50%, -50%)" }} />
      <Img
        src={staticFile(`mascotte/${fichier}`)}
        style={{ position: "relative", height: 320, objectFit: "contain", transform: `translateY(${Math.sin(frame / 14) * 6}px)` }}
      />
    </>
  );
};
