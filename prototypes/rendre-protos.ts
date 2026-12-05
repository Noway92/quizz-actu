import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import { bundle } from "@remotion/bundler";
import { renderMedia, renderStill, selectComposition } from "@remotion/renderer";

const dossier = resolve("sorties/archives/apercus/protos-intro-3d");
await mkdir(dossier, { recursive: true });

console.log("Bundling video/index.tsx...");
const serveUrl = await bundle({
  entryPoint: resolve("video/index.tsx"),
  publicDir: resolve("video/public"),
});

const protos = [
  { id: "ProtoIntro1Une", fichier: "1-plongee-une", stills: [35, 82] },
  { id: "ProtoIntro2Tunnel", fichier: "2-tunnel-actu", stills: [20, 68] },
  { id: "ProtoIntro3Studio", fichier: "3-ecran-studio", stills: [22, 74] },
];

for (const p of protos) {
  const t0 = Date.now();
  const composition = await selectComposition({ serveUrl, id: p.id });
  const sortie = resolve(dossier, `${p.fichier}.mp4`);
  await renderMedia({
    composition,
    serveUrl,
    codec: "h264",
    outputLocation: sortie,
    videoBitrate: "2500k",
    chromiumOptions: { gl: "swangle" },
    concurrency: 2,
  });
  for (const f of p.stills) {
    await renderStill({
      composition,
      serveUrl,
      frame: f,
      output: resolve(dossier, `${p.fichier}-f${f}.png`),
      chromiumOptions: { gl: "swangle" },
    });
  }
  console.log(`OK ${p.fichier}.mp4 (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
}
