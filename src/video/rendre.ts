import { mkdir, readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { bundle } from "@remotion/bundler";
import { renderMedia, renderStill, selectComposition } from "@remotion/renderer";
import { reglages } from "../../config/reglages.js";
import { dossierDuJour } from "../collecte/articles.js";
import type { DonneesVideo } from "../../video/types.js";
import { DOSSIER_PUBLIC } from "./preparer.js";

// Usage : tsx src/video/rendre.ts            -> video.mp4 complète
//         tsx src/video/rendre.ts muet       -> video-muette.mp4 sans aucun son (pour juger le visuel)
//         tsx src/video/rendre.ts still 450  -> image PNG de l'image 450 (pour valider la charte)
const [mode, imageDemandee] = process.argv.slice(2);

const donnees: DonneesVideo = JSON.parse(await readFile(join(DOSSIER_PUBLIC, "donnees.json"), "utf8"));
const serveUrl = await bundle({ entryPoint: resolve("video/index.tsx"), publicDir: resolve(DOSSIER_PUBLIC) });
const composition = await selectComposition({ serveUrl, id: "Quiz", inputProps: donnees });
const dossier = dossierDuJour();
await mkdir(dossier, { recursive: true });

if (mode === "still") {
  const image = Number(imageDemandee ?? 0);
  const sortie = join(dossier, `apercu-${image}.png`);
  await renderStill({ composition, serveUrl, output: sortie, frame: image, inputProps: donnees });
  console.log(`Image ${image} écrite : ${sortie}`);
} else {
  const muet = mode === "muet";
  const sortie = join(dossier, muet ? "video-muette.mp4" : "video.mp4");
  const debut = Date.now();
  let dernier = -1;
  await renderMedia({
    composition,
    serveUrl,
    codec: "h264",
    outputLocation: sortie,
    inputProps: donnees,
    videoBitrate: reglages.video.debitVideo,
    audioBitrate: "128k",
    muted: muet,
    onProgress: ({ progress }) => {
      const palier = Math.floor(progress * 10);
      if (palier !== dernier) {
        dernier = palier;
        console.log(`  rendu ${palier * 10} %`);
      }
    },
  });
  console.log(`Vidéo écrite : ${sortie} (${Math.round((Date.now() - debut) / 1000)} s, ${(composition.durationInFrames / composition.fps).toFixed(0)} s de vidéo)`);
}
