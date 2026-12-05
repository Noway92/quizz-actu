import { useEffect, useMemo, useState } from "react";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import {
  AbsoluteFill,
  Audio,
  Easing,
  Sequence,
  continueRender,
  delayRender,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { chargerPolices } from "../theme";
import { creerDecorJardin, creerPigeonToon } from "./toon3D";
import { ouvertureBec, type Audio as AudioDonnee } from "../types";

export interface PropsIntroCafe3D {
  date?: string;
  accroche?: string;
  audio?: AudioDonnee;
  editionSpeciale?: boolean;
}

const DATE_DEFAUT = "2026-12-03";
const ACCROCHE_DEFAUT = "10 questions d'actu. Un sans-faute ? Je n'y crois pas.";
const DEBUT_VOIX = 4;

// Page du journal (texture) et sa place sur la table, alignées sur sorties/build-cafe.py (NEWS_X/Y/W/H, rotation -0.04).
const PAGE_L = 1536;
const PAGE_H = 1780;
const JOURNAL = { x: -0.06, z: 0.32, largeur: 1.38, hauteur: 1.6, rotation: -0.04, surface: 0.023 };

// Carte du quiz imprimée sur la page, au format 9:16 comme les cartes de la vidéo (pixels de la texture).
const CARTE_PAGE = { x: 1059, y: 960, l: 400, h: 700 };

// Passage des coordonnées de la page à la scène Three.js (le haut de la page est vers le fond de la table).
const pageVersMonde = (px: number, py: number): [number, number, number] => {
  const lx = (px / PAGE_L - 0.5) * JOURNAL.largeur;
  const lz = (py / PAGE_H - 0.5) * JOURNAL.hauteur;
  const c = Math.cos(JOURNAL.rotation);
  const s = Math.sin(JOURNAL.rotation);
  return [JOURNAL.x + lx * c + lz * s, JOURNAL.surface, JOURNAL.z - lx * s + lz * c];
};

const CASE_QUIZ_MONDE = pageVersMonde(CARTE_PAGE.x + CARTE_PAGE.l / 2, CARTE_PAGE.y + CARTE_PAGE.h / 2);
const HAUTEUR_CARTE_MONDE = (CARTE_PAGE.h / PAGE_H) * JOURNAL.hauteur;
// Direction du haut de la page dans la scène : sert d'axe « haut » à la caméra quand elle regarde la carte d'aplomb.
const HAUT_PAGE: [number, number, number] = [-Math.sin(JOURNAL.rotation), 0, -Math.cos(JOURNAL.rotation)];

const dateLongue = (iso: string) => {
  const mois = [
    "JANVIER", "FÉVRIER", "MARS", "AVRIL", "MAI", "JUIN",
    "JUILLET", "AOÛT", "SEPTEMBRE", "OCTOBRE", "NOVEMBRE", "DÉCEMBRE",
  ];
  const [a, m, j] = iso.split("-").map(Number);
  return `${j === 1 ? "1ER" : j} ${mois[(m || 1) - 1]} ${a}`;
};

function dessinerTexteMultiLignes(
  ctx: CanvasRenderingContext2D,
  texte: string,
  x: number,
  y: number,
  maxLargeur: number,
  hauteurLigne: number,
) {
  const mots = texte.split(/\s+/);
  const lignes: string[] = [];
  let courant = "";
  for (const mot of mots) {
    const essai = courant ? `${courant} ${mot}` : mot;
    if (ctx.measureText(essai).width > maxLargeur && courant) {
      lignes.push(courant);
      courant = mot;
    } else {
      courant = essai;
    }
  }
  if (courant) lignes.push(courant);
  const debutY = y - ((lignes.length - 1) * hauteurLigne) / 2;
  lignes.forEach((l, i) => ctx.fillText(l, x, debutY + i * hauteurLigne));
}

function creerTextureJournalPapier(date: string, accroche: string, editionSpeciale: boolean) {
  const w = 1536;
  const h = 1780;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d")!;

  // 1. Fond papier journal réaliste (crème légèrement vieilli + grain fin)
  ctx.fillStyle = "#efe7d6";
  ctx.fillRect(0, 0, w, h);

  // Grain papier subtil
  ctx.fillStyle = "rgba(80, 68, 52, 0.035)";
  for (let i = 0; i < 4500; i++) {
    const gx = (i * 197) % w;
    const gy = (i * 353 + (i % 7) * 13) % h;
    ctx.fillRect(gx, gy, 3, 2);
  }

  // Ombre réaliste du pli central vertical du journal
  const pliGrad = ctx.createLinearGradient(w * 0.46, 0, w * 0.54, 0);
  pliGrad.addColorStop(0, "rgba(40,32,22,0)");
  pliGrad.addColorStop(0.47, "rgba(40,32,22,0.11)");
  pliGrad.addColorStop(0.5, "rgba(255,252,245,0.14)");
  pliGrad.addColorStop(0.54, "rgba(40,32,22,0.07)");
  pliGrad.addColorStop(1, "rgba(40,32,22,0)");
  ctx.fillStyle = pliGrad;
  ctx.fillRect(w * 0.46, 0, w * 0.08, h);

  // Double filet de marge journal classique
  ctx.strokeStyle = "#221e1a";
  ctx.lineWidth = 4;
  ctx.strokeRect(36, 36, w - 72, h - 72);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(44, 44, w - 88, h - 88);

  // 2. En-tête de vrai quotidien français (serif élégant)
  ctx.fillStyle = "#1a1714";
  ctx.font = "700 22px Georgia, 'Times New Roman', serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText("FONDÉ À PARIS", 64, 78);
  ctx.textAlign = "center";
  ctx.fillText(`ÉDITION DU ${dateLongue(date)}`, w / 2, 78);
  ctx.textAlign = "right";
  ctx.fillText("N° 2026 · 1,50 €", w - 64, 78);

  // Filet horizontal sous sur-titre
  ctx.fillStyle = "#1a1714";
  ctx.fillRect(60, 102, w - 120, 3);

  // Titre du journal en serif massif
  ctx.font = "900 102px Georgia, 'Times New Roman', serif";
  ctx.textAlign = "center";
  ctx.fillText("LE QUOTIDIEN", w / 2, 168);

  // Double filet sous le titre
  ctx.fillRect(60, 224, w - 120, 6);
  ctx.fillRect(60, 235, w - 120, 2);

  // 3. COLONNE GAUCHE : vrais articles de journal (texte + photo N&B + sous-colonnes)
  const gX = 64;
  const gW = w * 0.43;

  // Grand titre de Une à gauche
  ctx.fillStyle = "#1a1714";
  ctx.font = "900 50px Georgia, 'Times New Roman', serif";
  ctx.textAlign = "left";
  ctx.fillText("L'actualité du matin", gX, 290);
  ctx.fillText("à la loupe", gX, 344);

  ctx.font = "italic 24px Georgia, 'Times New Roman', serif";
  ctx.fillStyle = "#4a433b";
  ctx.fillText("Économie, sport, sciences et insolite : le point complet.", gX, 392);

  // Photo éditoriale noir & blanc stylisée (toits de Paris / journal)
  const phY = 424;
  const phH = 310;
  const phGrad = ctx.createLinearGradient(gX, phY, gX, phY + phH);
  phGrad.addColorStop(0, "#b8b0a2");
  phGrad.addColorStop(0.65, "#877f73");
  phGrad.addColorStop(1, "#3b3630");
  ctx.fillStyle = phGrad;
  ctx.fillRect(gX, phY, gW, phH);
  // Silhouette stylisée immeubles / Tour Eiffel dans la photo N&B
  ctx.fillStyle = "#2d2924";
  ctx.fillRect(gX + 24, phY + 170, 110, 140);
  ctx.fillRect(gX + 150, phY + 140, 130, 170);
  ctx.fillRect(gX + 440, phY + 160, 180, 150);
  ctx.beginPath();
  ctx.moveTo(gX + 350, phY + 40);
  ctx.lineTo(gX + 395, phY + 310);
  ctx.lineTo(gX + 305, phY + 310);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#1a1714";
  ctx.lineWidth = 3;
  ctx.strokeRect(gX, phY, gW, phH);

  ctx.fillStyle = "#4a433b";
  ctx.font = "italic 18px Georgia, serif";
  ctx.fillText("Paris au petit matin, avant l'ouverture des terrasses. (Archives)", gX, phY + phH + 22);

  // Colonnes de texte imprimé réaliste sous la photo
  const dessinerColonneTexte = (cx: number, cy: number, cw: number, nbLignes: number) => {
    ctx.fillStyle = "#2b2621";
    for (let l = 0; l < nbLignes; l++) {
      const ly = cy + l * 22;
      if (l % 7 === 0 && l > 0) continue; // saut de paragraphe
      const larg = l % 7 === 6 ? cw * 0.65 : cw * (0.92 + ((l * 13) % 8) * 0.01);
      ctx.globalAlpha = 0.72;
      ctx.fillRect(cx, ly, larg, 8);
      ctx.globalAlpha = 0.35;
      ctx.fillRect(cx, ly + 9, larg * 0.94, 3);
    }
    ctx.globalAlpha = 1;
  };

  dessinerColonneTexte(gX, 790, gW * 0.47, 18);
  dessinerColonneTexte(gX + gW * 0.52, 790, gW * 0.47, 18);

  // Filet séparateur + 2e article en bas à gauche
  ctx.fillStyle = "#1a1714";
  ctx.fillRect(gX, 1210, gW, 3);
  ctx.font = "900 34px Georgia, serif";
  ctx.fillText("CULTURE · LES RENDEZ-VOUS", gX, 1254);
  dessinerColonneTexte(gX, 1290, gW * 0.47, 16);
  dessinerColonneTexte(gX + gW * 0.52, 1290, gW * 0.47, 16);

  // 4. COLONNE DROITE HAUT : brèves & météo (pour que la case Quiz ne soit qu'UNE case parmi la page !)
  const dX = w * 0.53;
  const dW = w * 0.42;

  ctx.fillStyle = "#1a1714";
  ctx.font = "900 34px Georgia, serif";
  ctx.textAlign = "left";
  ctx.fillText("EN BREF CE MATIN", dX, 286);
  ctx.fillRect(dX, 308, dW, 3);
  dessinerColonneTexte(dX, 330, dW * 0.58, 13);

  // Encadré météo à droite des brèves
  const mX = dX + dW * 0.63;
  const mW = dW * 0.37;
  ctx.fillStyle = "#e6dcc7";
  ctx.fillRect(mX, 326, mW, 270);
  ctx.strokeStyle = "#1a1714";
  ctx.lineWidth = 3;
  ctx.strokeRect(mX, 326, mW, 270);
  ctx.fillStyle = "#1a1714";
  ctx.font = "900 24px Roboto, sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("MÉTÉO", mX + mW / 2, 362);
  ctx.font = "900 52px Roboto, sans-serif";
  ctx.fillText("11°C", mX + mW / 2, 434);
  ctx.font = "700 22px Roboto, sans-serif";
  ctx.fillStyle = "#4a433b";
  ctx.fillText("PARIS", mX + mW / 2, 488);
  ctx.fillText("Éclaircies", mX + mW / 2, 524);
  ctx.fillText("matinales", mX + mW / 2, 554);

  // Rubrique jeux sous la météo : la carte du quiz n'est qu'un élément de la page
  ctx.fillStyle = "#1a1714";
  ctx.fillRect(dX, 650, dW, 3);
  ctx.font = "900 34px Georgia, serif";
  ctx.textAlign = "left";
  ctx.fillText("JEUX & DÉFIS", dX, 694);
  ctx.font = "italic 20px Georgia, serif";
  ctx.fillStyle = "#4a433b";
  ctx.fillText("Mots croisés, énigme et le quiz du jour.", dX, 730);
  dessinerColonneTexte(dX, 760, dW, 7);

  // Petite grille de mots croisés dans la colonne étroite à gauche de la carte
  const gx = dX;
  const gy = 960;
  const cel = 28;
  for (let i = 0; i < 7; i++) {
    for (let j = 0; j < 7; j++) {
      const noire = (i * 3 + j * 5) % 7 === 0 || (i === 3 && j % 2 === 1);
      ctx.fillStyle = noire ? "#1a1714" : "#f7f1e3";
      ctx.fillRect(gx + j * cel, gy + i * cel, cel, cel);
      ctx.strokeStyle = "#1a1714";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(gx + j * cel, gy + i * cel, cel, cel);
    }
  }
  dessinerColonneTexte(dX, 1180, 196, 21);

  // =========================================================================
  // 5. LA CARTE DU QUIZ : petite carte au format 9:16 (comme les cartes de la vidéo),
  //    imprimée en bas à droite de la page. La caméra plonge dedans.
  // =========================================================================
  const { x: qx, y: qy, l: qw, h: qh } = CARTE_PAGE;
  const rayon = 18;
  const rectArrondi = (x: number, y: number, rw: number, rh: number) => {
    ctx.beginPath();
    ctx.moveTo(x + rayon, y);
    ctx.arcTo(x + rw, y, x + rw, y + rh, rayon);
    ctx.arcTo(x + rw, y + rh, x, y + rh, rayon);
    ctx.arcTo(x, y + rh, x, y, rayon);
    ctx.arcTo(x, y, x + rw, y, rayon);
    ctx.closePath();
  };

  // Ombre dure décalée, comme les cartes de la vidéo
  ctx.fillStyle = "#141414";
  rectArrondi(qx + 12, qy + 12, qw, qh);
  ctx.fill();
  ctx.fillStyle = "#fffdf7";
  rectArrondi(qx, qy, qw, qh);
  ctx.fill();
  ctx.strokeStyle = "#141414";
  ctx.lineWidth = 7;
  ctx.stroke();

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const cx = qx + qw / 2;

  // Titre sobre, surligné au marqueur jaune
  ctx.fillStyle = editionSpeciale ? "rgba(220,38,38,0.85)" : "rgba(255,198,26,0.9)";
  ctx.fillRect(cx - 150, qy + 74, 300, 26);
  ctx.fillStyle = "#141414";
  ctx.font = "900 52px Roboto, sans-serif";
  ctx.fillText("QUIZ ACTU", cx, qy + 70);
  ctx.font = "700 17px Roboto, sans-serif";
  ctx.fillStyle = "#5b544b";
  ctx.fillText(`ÉDITION DU ${dateLongue(date)}`, cx, qy + 126);

  ctx.fillStyle = "#141414";
  ctx.fillRect(qx + 40, qy + 156, qw - 80, 3);

  // Accroche du jour
  ctx.font = "900 34px Roboto, sans-serif";
  dessinerTexteMultiLignes(ctx, accroche, cx, qy + 330, qw - 70, 44);

  ctx.fillRect(qx + 40, qy + 505, qw - 80, 3);
  ctx.fillStyle = "#b91c1c";
  ctx.font = "900 21px Roboto, sans-serif";
  ctx.fillText("10 QUESTIONS · 3s CHRONO", cx, qy + 545);

  // Catégories en simples pastilles, sans gros aplats
  const categories = [
    { nom: "FRANCE", col: "#2563eb" },
    { nom: "MONDE", col: "#16a34a" },
    { nom: "TECH", col: "#7c3aed" },
    { nom: "INSOLITE", col: "#ea580c" },
  ];
  ctx.font = "700 15px Roboto, sans-serif";
  categories.forEach((c, i) => {
    const px = qx + 40 + (i % 2) * ((qw - 80) / 2);
    const py = qy + 600 + Math.floor(i / 2) * 36;
    ctx.fillStyle = c.col;
    ctx.beginPath();
    ctx.arc(px + 14, py, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#3a342d";
    ctx.textAlign = "left";
    ctx.fillText(c.nom, px + 32, py + 1);
  });
  ctx.textAlign = "center";

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

function useAssets3D(date: string, accroche: string, editionSpeciale: boolean) {
  const [handle] = useState(() => delayRender("assets-jardin-3d"));
  const [cafeScene, setCafeScene] = useState<THREE.Group | null>(null);
  const [pigeonScene, setPigeonScene] = useState<THREE.Group | null>(null);

  useEffect(() => {
    let annule = false;
    chargerPolices()
      .catch(() => undefined)
      .then(() => {
        if (annule) return;
        setCafeScene(creerDecorJardin());
        setPigeonScene(creerPigeonToon());
        continueRender(handle);
      });
    return () => {
      annule = true;
    };
  }, [handle]);

  // Applique la texture dynamique du journal du jour sur le mesh "NewspaperTop"
  const texJournal = useMemo(() => {
    if (!cafeScene) return null;
    return creerTextureJournalPapier(date, accroche, editionSpeciale);
  }, [cafeScene, date, accroche, editionSpeciale]);

  useEffect(() => {
    if (!cafeScene || !texJournal) return;
    cafeScene.traverse((obj) => {
      if (obj instanceof THREE.Mesh && (obj.name === "NewspaperTop" || obj.material?.name === "NewspaperTop")) {
        const mat = obj.material as THREE.MeshStandardMaterial;
        mat.map = texJournal;
        mat.color.set("#ffffff");
        mat.roughness = 0.88;
        mat.needsUpdate = true;
      }
    });
    return () => {
      texJournal.dispose();
    };
  }, [cafeScene, texJournal]);

  // Étiquette « PRESSE » de la sacoche du pigeon
  useEffect(() => {
    if (!pigeonScene) return;
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 96;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, 256, 96);
    ctx.strokeStyle = "#141414";
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 248, 88);
    ctx.fillStyle = "#141414";
    ctx.font = "900 50px Roboto, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("PRESSE", 128, 50);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    pigeonScene.traverse((obj) => {
      if (obj instanceof THREE.Mesh && obj.name === "PresseBadge") {
        const mat = obj.material as THREE.MeshBasicMaterial;
        mat.map = tex;
        mat.needsUpdate = true;
      }
    });
    return () => tex.dispose();
  }, [pigeonScene]);

  return { cafeScene, pigeonScene };
}

const ControleCamera = ({
  pos,
  cible,
  haut = [0, 1, 0],
  fov = 44,
}: {
  pos: [number, number, number];
  cible: [number, number, number];
  haut?: [number, number, number];
  fov?: number;
}) => {
  const { camera } = useThree();
  camera.position.set(pos[0], pos[1], pos[2]);
  camera.up.set(haut[0], haut[1], haut[2]).normalize();
  camera.lookAt(cible[0], cible[1], cible[2]);
  if (camera instanceof THREE.PerspectiveCamera && Math.abs(camera.fov - fov) > 0.01) {
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }
  return null;
};

const SceneCafeBlender = ({
  cafeScene,
  pigeonScene,
  frame,
  fps,
  duree,
  ouverture,
}: {
  cafeScene: THREE.Group;
  pigeonScene: THREE.Group;
  frame: number;
  fps: number;
  duree: number;
  ouverture: number;
}) => {
  // Animation du Pigeon 3D Blender (vol depuis la droite -> atterrissage derrière le journal)
  const tVol = interpolate(frame, [0, 28], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });
  const enVol = frame < 28;
  const arcY = Math.sin(tVol * Math.PI) * 0.58;
  const atterrissage = spring({ frame: Math.max(0, frame - 27), fps, config: { damping: 9, stiffness: 210 } });
  const squashY = frame >= 27 ? interpolate(atterrissage, [0, 0.4, 1], [0.85, 1.06, 1]) : 1;
  const squashXZ = frame >= 27 ? interpolate(atterrissage, [0, 0.4, 1], [1.1, 0.97, 1]) : 1;

  const px = interpolate(tVol, [0, 1], [2.2, -0.14]);
  const py = interpolate(tVol, [0, 1], [1.85, 0.01]) + arcY;
  const pz = interpolate(tVol, [0, 1], [-0.25, -0.8]);

  const rotY = interpolate(tVol, [0, 0.78, 1], [-1.3, -0.5, -0.08]);
  const rotZ = enVol ? interpolate(tVol, [0, 0.5, 1], [0.28, 0.14, 0]) : Math.sin(frame * 0.12) * 0.03;
  const rotX = enVol ? interpolate(tVol, [0, 0.7, 1], [0.22, 0.08, 0]) : 0;

  // Animer les sous-objets nommés du Pigeon (ailes, tête, bec inférieur, pattes)
  const fonduAile = interpolate(frame, [24, 32], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const battement = Math.sin(frame * 1.15) * 0.95 + 0.2;
  const salut = frame >= 32 && frame <= 50 ? Math.sin(interpolate(frame, [32, 50], [0, Math.PI * 2])) * 0.35 : 0;

  const wingL = pigeonScene.getObjectByName("WingLeft");
  const wingR = pigeonScene.getObjectByName("WingRight");
  const head = pigeonScene.getObjectByName("Head");
  const beakLower = pigeonScene.getObjectByName("BeakLower");
  const legL = pigeonScene.getObjectByName("LegLeft");
  const legR = pigeonScene.getObjectByName("LegRight");

  if (wingL) wingL.rotation.z = fonduAile * (0.45 + battement) + (1 - fonduAile) * Math.max(0, salut);
  if (wingR) wingR.rotation.z = -fonduAile * (0.45 + battement);
  if (head) head.rotation.x = enVol ? -0.14 : Math.sin(frame * 0.16) * 0.06;
  if (beakLower) beakLower.rotation.x = 0.04 + ouverture * 0.38;
  if (legL) legL.rotation.x = enVol ? 0.6 : 0;
  if (legR) legR.rotation.x = enVol ? 0.6 : 0;

  // Petite vie dans le jardin : l'écureuil et le lapin sautillent, les canards flottent.
  const anime = (nom: string, dy: number) => {
    const o = cafeScene.getObjectByName(nom);
    if (o) o.position.y = (o.userData.baseY as number) + dy;
  };
  anime("Ecureuil", Math.abs(Math.sin(frame * 0.35)) * 0.12);
  anime("Lapin", Math.max(0, Math.sin(frame * 0.22 + 1)) * 0.18);
  anime("Canard1", Math.sin(frame * 0.15) * 0.015);
  anime("Canard2", Math.sin(frame * 0.15 + 2) * 0.015);

  // Chorégraphie caméra : plan du café -> rapprochement de la table -> descente d'aplomb sur la carte du quiz,
  // qui finit par remplir l'écran (même format 9:16 que les cartes des questions).
  const debutPlongee = Math.round(duree * 0.52);
  const finPlongee = duree - 7;

  const glide = interpolate(frame, [0, debutPlongee], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.cubic),
  });
  const plongee = interpolate(frame, [debutPlongee, finPlongee], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.cubic),
  });

  const fovFinal = 50;
  const hauteurFinale = (HAUTEUR_CARTE_MONDE / 2 / Math.tan(((fovFinal / 2) * Math.PI) / 180)) * 0.97;

  const xBase = interpolate(glide, [0, 1], [-0.9, 0.12]);
  const yBase = interpolate(glide, [0, 1], [2.05, 1.9]);
  const zBase = interpolate(glide, [0, 1], [5.4, 2.1]);

  const camX = interpolate(plongee, [0, 1], [xBase, CASE_QUIZ_MONDE[0]]);
  const camY = interpolate(plongee, [0, 1], [yBase, CASE_QUIZ_MONDE[1] + hauteurFinale]);
  const camZ = interpolate(plongee, [0, 1], [zBase, CASE_QUIZ_MONDE[2]]);

  const cibleX = interpolate(plongee, [0, 1], [interpolate(glide, [0, 1], [-0.05, 0.1]), CASE_QUIZ_MONDE[0]]);
  const cibleY = interpolate(plongee, [0, 1], [interpolate(glide, [0, 1], [0.68, 0.22]), CASE_QUIZ_MONDE[1]]);
  const cibleZ = interpolate(plongee, [0, 1], [interpolate(glide, [0, 1], [-0.35, 0.15]), CASE_QUIZ_MONDE[2]]);

  const haut: [number, number, number] = [
    interpolate(plongee, [0, 1], [0, HAUT_PAGE[0]]),
    interpolate(plongee, [0, 1], [1, HAUT_PAGE[1]]),
    interpolate(plongee, [0, 1], [0, HAUT_PAGE[2]]),
  ];

  const fov = interpolate(plongee, [0, 1], [46, fovFinal]);

  return (
    <>
      <color attach="background" args={["#8fd0f2"]} />
      <fog attach="fog" args={["#bfe3f5", 18, 60]} />
      <ambientLight intensity={0.9} />
      <directionalLight position={[4, 7, 5]} intensity={2.2} color="#fff6e0" />

      <ControleCamera pos={[camX, camY, camZ]} cible={[cibleX, cibleY, cibleZ]} haut={haut} fov={fov} />

      <primitive object={cafeScene} />
      <primitive
        object={pigeonScene}
        position={[px, py, pz]}
        rotation={[rotX, rotY, rotZ]}
        scale={[0.8 * squashXZ, 0.8 * squashY, 0.8 * squashXZ]}
      />
    </>
  );
};

export const IntroCafe3D = ({
  date = DATE_DEFAUT,
  accroche = ACCROCHE_DEFAUT,
  audio,
  editionSpeciale = false,
}: PropsIntroCafe3D) => {
  const { cafeScene, pigeonScene } = useAssets3D(date, accroche, editionSpeciale);
  const frame = useCurrentFrame();
  const { width, height, fps, durationInFrames } = useVideoConfig();

  const ouverture = audio
    ? (ouvertureBec(audio, DEBUT_VOIX, frame) ?? 0)
    : frame >= 28 && frame % 10 < 5
      ? 0.65
      : 0.06;

  const fonduSortie = interpolate(frame, [durationInFrames - 8, durationInFrames - 1], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ background: "#f4ead5" }}>
      {cafeScene && pigeonScene ? (
        <ThreeCanvas width={width} height={height}>
          <SceneCafeBlender
            cafeScene={cafeScene}
            pigeonScene={pigeonScene}
            frame={frame}
            fps={fps}
            duree={durationInFrames}
            ouverture={ouverture}
          />
        </ThreeCanvas>
      ) : null}

      {fonduSortie > 0 ? (
        <AbsoluteFill style={{ background: "#f4ead5", opacity: fonduSortie, pointerEvents: "none" }} />
      ) : null}

      {audio ? (
        <>
          <Sequence from={1} durationInFrames={fps} layout="none">
            <Audio src={staticFile("sons/fin.wav")} volume={0.32} />
          </Sequence>
          <Sequence from={DEBUT_VOIX} layout="none">
            <Audio src={staticFile(audio.fichier)} />
          </Sequence>
        </>
      ) : null}
    </AbsoluteFill>
  );
};
