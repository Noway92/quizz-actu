import { AbsoluteFill } from "remotion";
import { Pigeon } from "./Pigeon";

// Photo de profil TikTok (carree, le pigeon reste dans le cercle de recadrage).
export const PhotoProfil = () => (
  <AbsoluteFill style={{ background: "#FDF6E3", alignItems: "center", justifyContent: "center" }}>
    <Pigeon pose="content" taille={1000} style={{ overflow: "visible" }} />
  </AbsoluteFill>
);
