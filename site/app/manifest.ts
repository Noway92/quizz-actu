import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Quiz Actu — Le quiz de l'actualité du jour",
    short_name: "Quiz Actu",
    description: "Chaque jour, 10 questions sur l'actualité. Joue au quiz du jour, collectionne les Cartes Scoop et habille ton Pigeon.",
    start_url: "/",
    display: "standalone",
    background_color: "#f4ead5",
    theme_color: "#141414",
    lang: "fr",
    icons: [
      {
        src: "/pigeon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
  };
}
