import { join } from "node:path";
import type { NextConfig } from "next";

// Racine élargie au projet : le site lit les réglages partagés de ../config (durée du chrono, couleurs).
const racine = join(__dirname, "..");

const config: NextConfig = {
  turbopack: { root: racine },
  outputFileTracingRoot: racine,
  images: { unoptimized: true },
};

export default config;
