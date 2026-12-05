import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import { bundle } from "@remotion/bundler";
import { renderMedia, renderStill, selectComposition } from "@remotion/renderer";

const dossier = resolve("sorties/archives/apercus/protos-intro-3d");
await mkdir(dossier, { recursive: true });

const serveUrl = await bundle({
  entryPoint: resolve("video/index.tsx"),
  publicDir: resolve("video/public"),
});

const t0 = Date.now();
const composition = await selectComposition({ serveUrl, id: "IntroCafe3D" });
await renderMedia({
  composition,
  serveUrl,
  codec: "h264",
  outputLocation: resolve(dossier, "4-cafe-parisien.mp4"),
  videoBitrate: "2500k",
  chromiumOptions: { gl: "swangle" },
  concurrency: 2,
});
for (const f of [10, 34, 64, 86, 98]) {
  await renderStill({
    composition,
    serveUrl,
    frame: f,
    output: resolve(dossier, `4-cafe-parisien-f${f}.png`),
    chromiumOptions: { gl: "swangle" },
  });
}
console.log(`OK 4-cafe-parisien.mp4 (${((Date.now() - t0) / 1000).toFixed(1)} s)`);

