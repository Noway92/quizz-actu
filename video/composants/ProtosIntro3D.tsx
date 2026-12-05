import { useEffect, useMemo, useState } from "react";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import {
  AbsoluteFill,
  Easing,
  continueRender,
  delayRender,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { chargerPolices, MARGE_GAUCHE } from "../theme";
import { Mascotte } from "./Mascotte";
import { choisirTenue } from "../tenues";

export interface PropsProtoIntro3D {
  date?: string;
  accroche?: string;
}

const DATE_DEFAUT = "2026-12-02";
const ACCROCHE_DEFAUT = "10 questions d'actu. Un sans-faute ? Je n'y crois pas.";

const dateLongue = (iso: string) => {
  const mois = [
    "JANVIER", "FÉVRIER", "MARS", "AVRIL", "MAI", "JUIN",
    "JUILLET", "AOÛT", "SEPTEMBRE", "OCTOBRE", "NOVEMBRE", "DÉCEMBRE",
  ];
  const [a, m, j] = iso.split("-").map(Number);
  return `${j === 1 ? "1ER" : j} ${mois[(m || 1) - 1]} ${a}`;
};

function usePolicesPretes() {
  const [handle] = useState(() => delayRender("polices-proto-3d"));
  const [pret, setPret] = useState(false);
  useEffect(() => {
    chargerPolices()
      .catch(() => undefined)
      .finally(() => {
        setPret(true);
        continueRender(handle);
      });
  }, [handle]);
  return pret;
}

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

function creerTextureCanvas(largeur: number, hauteur: number, dessiner: (ctx: CanvasRenderingContext2D, w: number, h: number) => void) {
  const canvas = document.createElement("canvas");
  canvas.width = largeur;
  canvas.height = hauteur;
  const ctx = canvas.getContext("2d")!;
  dessiner(ctx, largeur, hauteur);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

const ControleCamera = ({
  pos,
  cible,
  fov = 45,
  roll = 0,
}: {
  pos: [number, number, number];
  cible: [number, number, number];
  fov?: number;
  roll?: number;
}) => {
  const { camera } = useThree();
  camera.position.set(pos[0], pos[1], pos[2]);
  camera.lookAt(cible[0], cible[1], cible[2]);
  if (roll !== 0) camera.rotateZ(roll);
  if (camera instanceof THREE.PerspectiveCamera && Math.abs(camera.fov - fov) > 0.01) {
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }
  return null;
};

/* ============================================================================
 * PROTO 1 : « Plongée dans la Une » (Journal Pop-Up 3D)
 * ========================================================================== */

const PASTILLES_3D: { nom: string; couleur: string; pos: [number, number, number]; rot: number; delai: number }[] = [
  { nom: "FRANCE", couleur: "#2563eb", pos: [-1.75, 2.35, 0.72], rot: 0.14, delai: 6 },
  { nom: "MONDE", couleur: "#16a34a", pos: [1.72, 2.42, 0.85], rot: -0.12, delai: 10 },
  { nom: "TECH", couleur: "#7c3aed", pos: [-1.82, -1.78, 0.78], rot: -0.1, delai: 14 },
  { nom: "INSOLITE", couleur: "#ea580c", pos: [1.75, -1.72, 0.9], rot: 0.11, delai: 18 },
];

const SceneUne3D = ({
  frame,
  fps,
  date,
  accroche,
}: {
  frame: number;
  fps: number;
  date: string;
  accroche: string;
}) => {
  const texUne = useMemo(
    () =>
      creerTextureCanvas(1024, 1344, (ctx, w, h) => {
        // Fond papier crème
        ctx.fillStyle = "#fffdf7";
        ctx.fillRect(0, 0, w, h);

        // Bordure encre épaisse
        ctx.strokeStyle = "#141414";
        ctx.lineWidth = 24;
        ctx.strokeRect(12, 12, w - 24, h - 24);

        // Bandeau date
        ctx.fillStyle = "#e8374b";
        ctx.fillRect(42, 46, w - 84, 72);
        ctx.strokeStyle = "#141414";
        ctx.lineWidth = 8;
        ctx.strokeRect(42, 46, w - 84, 72);
        ctx.fillStyle = "#ffffff";
        ctx.font = "900 34px Roboto, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(`ÉDITION DU ${dateLongue(date)}`, w / 2, 84);

        // Gros titre QUIZ ACTU sur jaune
        ctx.fillStyle = "#ffc61a";
        ctx.fillRect(42, 144, w - 84, 176);
        ctx.strokeStyle = "#141414";
        ctx.lineWidth = 10;
        ctx.strokeRect(42, 144, w - 84, 176);
        ctx.fillStyle = "#141414";
        ctx.font = "900 118px Roboto, sans-serif";
        ctx.fillText("QUIZ ACTU", w / 2, 236);

        // Cadre central (portail dans lequel on plonge)
        ctx.fillStyle = "#f4ead5";
        ctx.fillRect(58, 360, w - 116, 680);
        ctx.strokeStyle = "#141414";
        ctx.lineWidth = 14;
        ctx.strokeRect(58, 360, w - 116, 680);

        // Trame légère dans le portail
        ctx.fillStyle = "rgba(20,20,20,0.06)";
        for (let x = 88; x < w - 80; x += 42) {
          for (let y = 390; y < 1020; y += 42) {
            ctx.beginPath();
            ctx.arc(x, y, 4, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Encart accroche jaune vif au centre du portail
        ctx.fillStyle = "#fff49c";
        ctx.fillRect(96, 440, w - 192, 340);
        ctx.strokeStyle = "#141414";
        ctx.lineWidth = 10;
        ctx.strokeRect(96, 440, w - 192, 340);
        ctx.fillStyle = "#141414";
        ctx.font = "900 58px Roboto, sans-serif";
        dessinerTexteMultiLignes(ctx, accroche, w / 2, 610, w - 260, 74);

        // Pied de carte
        ctx.fillStyle = "#b91c1c";
        ctx.font = "900 40px Roboto, sans-serif";
        ctx.fillText("10 QUESTIONS · 3 SECONDES CHRONO", w / 2, 920);

        // Fausses colonnes journal en bas
        ctx.fillStyle = "#141414";
        for (let col = 0; col < 3; col++) {
          const cx = 62 + col * 314;
          for (let l = 0; l < 5; l++) {
            ctx.globalAlpha = l === 0 ? 0.85 : 0.25;
            ctx.fillRect(cx, 1085 + l * 38, l === 4 ? 180 : 275, l === 0 ? 22 : 14);
          }
        }
        ctx.globalAlpha = 1;
      }),
    [date, accroche],
  );

  const texPastilles = useMemo(
    () =>
      PASTILLES_3D.map((p) =>
        creerTextureCanvas(384, 128, (ctx, w, h) => {
          ctx.fillStyle = p.couleur;
          ctx.fillRect(0, 0, w, h);
          ctx.strokeStyle = "#141414";
          ctx.lineWidth = 18;
          ctx.strokeRect(9, 9, w - 18, h - 18);
          ctx.fillStyle = "#ffffff";
          ctx.font = "900 54px Roboto, sans-serif";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(p.nom, w / 2, h / 2 + 3);
        }),
      ),
    [],
  );

  useEffect(
    () => () => {
      texUne.dispose();
      texPastilles.forEach((t) => t.dispose());
    },
    [texUne, texPastilles],
  );

  const impact = spring({ frame, fps, config: { damping: 12, stiffness: 160 } });
  const plongee = interpolate(frame, [68, 102], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.in(Easing.exp),
  });

  // Caméra : arrivée 3/4 dynamique → parallaxe douce → plongée droit dans le cadre central
  const camX = interpolate(impact, [0, 1], [-2.8, 0.35]) * (1 - plongee) + Math.sin(frame * 0.07) * 0.18 * (1 - plongee);
  const camY = interpolate(impact, [0, 1], [1.1, 0.1]) * (1 - plongee) + interpolate(plongee, [0, 1], [0, -0.05]);
  const camZ = interpolate(impact, [0, 1], [10.8, 7.6]) * (1 - plongee) + interpolate(plongee, [0, 1], [0, 0.55]);
  const fov = interpolate(plongee, [0, 1], [44, 68]);

  const rotUneY = interpolate(impact, [0, 1], [0.42, -0.06]) * (1 - plongee);
  const rotUneX = interpolate(impact, [0, 1], [-0.18, 0.03]) * (1 - plongee);

  return (
    <>
      <color attach="background" args={["#f4ead5"]} />
      <ambientLight intensity={0.85} />
      <directionalLight position={[5, 8, 9]} intensity={1.15} color="#fff7e6" />
      <directionalLight position={[-6, -3, 5]} intensity={0.45} color="#ffc61a" />
      <ControleCamera pos={[camX, camY, camZ]} cible={[0, -0.05, 0]} fov={fov} />

      {/* Groupe Journal 3D épais */}
      <group rotation={[rotUneX, rotUneY, -0.025 * (1 - plongee)]} position={[0, 0.25, 0]}>
        {/* Tranche / épaisseur du journal (plusieurs feuilles) */}
        <mesh position={[0.08, -0.08, -0.22]}>
          <boxGeometry args={[3.95, 5.15, 0.28]} />
          <meshStandardMaterial color="#141414" roughness={0.9} />
        </mesh>
        <mesh position={[0, 0, -0.08]}>
          <boxGeometry args={[3.9, 5.1, 0.16]} />
          <meshStandardMaterial color="#e8dcc0" roughness={0.8} />
        </mesh>
        {/* Face avant avec texture Une */}
        <mesh position={[0, 0, 0.01]}>
          <planeGeometry args={[3.86, 5.06]} />
          <meshStandardMaterial map={texUne} roughness={0.65} />
        </mesh>

        {/* Cadre portail en relief autour de l'accroche */}
        <mesh position={[0, -0.1, 0.08]}>
          <boxGeometry args={[3.15, 0.09, 0.14]} />
          <meshStandardMaterial color="#ffc61a" emissive="#ffc61a" emissiveIntensity={0.25 + plongee * 0.9} />
        </mesh>
      </group>

      {/* 4 pastilles catégories 3D flottantes devant la Une */}
      {PASTILLES_3D.map((p, i) => {
        const pop = spring({ frame: Math.max(0, frame - p.delai), fps, config: { damping: 11, stiffness: 200 } });
        const flottement = Math.sin(frame * 0.1 + i * 1.4) * 0.08;
        const ecart = 1 + plongee * 1.6;
        return (
          <group
            key={p.nom}
            position={[p.pos[0] * ecart, p.pos[1] * ecart + flottement, p.pos[2] + plongee * 2.5]}
            rotation={[0.05, -0.08 * (i % 2 === 0 ? 1 : -1), p.rot]}
            scale={[pop, pop, pop]}
          >
            <mesh position={[0.04, -0.04, -0.06]}>
              <boxGeometry args={[1.38, 0.48, 0.12]} />
              <meshStandardMaterial color="#141414" />
            </mesh>
            <mesh>
              <boxGeometry args={[1.34, 0.45, 0.1]} />
              <meshStandardMaterial map={texPastilles[i]} roughness={0.4} />
            </mesh>
          </group>
        );
      })}

      {/* Formes géométriques 3D en orbite (confettis BD) */}
      {[
        { pos: [-2.3, 0.8, -1.2] as [number, number, number], col: "#ffc61a", r: 0.24 },
        { pos: [2.4, 0.5, -1.5] as [number, number, number], col: "#e8374b", r: 0.22 },
        { pos: [-2.1, -2.6, -0.8] as [number, number, number], col: "#2563eb", r: 0.2 },
        { pos: [2.2, -2.5, -1.1] as [number, number, number], col: "#16a34a", r: 0.25 },
      ].map((o, i) => (
        <mesh
          key={i}
          position={[o.pos[0], o.pos[1] + Math.sin(frame * 0.08 + i) * 0.25, o.pos[2] + plongee * 3]}
          rotation={[frame * 0.04 + i, frame * 0.06, 0]}
        >
          <octahedronGeometry args={[o.r, 0]} />
          <meshStandardMaterial color={o.col} roughness={0.35} metalness={0.1} />
        </mesh>
      ))}
    </>
  );
};

export const ProtoIntro1Une = ({ date = DATE_DEFAUT, accroche = ACCROCHE_DEFAUT }: PropsProtoIntro3D) => {
  usePolicesPretes();
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();

  const rebondPigeon = spring({ frame: Math.max(0, frame - 4), fps, config: { damping: 11, stiffness: 165 } });
  const sortiePigeon = interpolate(frame, [66, 90], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.in(Easing.cubic) });
  const flashSortie = interpolate(frame, [94, 104], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ background: "#f4ead5" }}>
      <ThreeCanvas width={width} height={height}>
        <SceneUne3D frame={frame} fps={fps} date={date} accroche={accroche} />
      </ThreeCanvas>

      {/* Pigeon SVG synchronisé au premier plan qui s'écarte au moment de la plongée */}
      <div
        style={{
          position: "absolute",
          left: MARGE_GAUCHE + 230,
          top: interpolate(rebondPigeon, [0, 1], [1560, 1210]) + sortiePigeon * 520,
          transform: `scale(${1 + sortiePigeon * 0.55})`,
          opacity: 1 - sortiePigeon,
          pointerEvents: "none",
        }}
      >
        <Mascotte
          x={0}
          y={0}
          taille={400}
          etat={frame < 18 ? "salut" : frame % 12 < 6 ? "parle" : "content"}
          ouverture={frame % 12 < 6 ? 0.65 : 0.1}
          tenue={choisirTenue(date)}
        />
      </div>

      {/* Transition fluide vers le fond papier de la Question 1 */}
      {flashSortie > 0 ? (
        <AbsoluteFill style={{ background: "#f4ead5", opacity: flashSortie, pointerEvents: "none" }} />
      ) : null}
    </AbsoluteFill>
  );
};

/* ============================================================================
 * PROTO 2 : « Le Tunnel de l'Actu » (Couloir d'Arches 3D)
 * ========================================================================== */

const Arche3D = ({
  z,
  couleur,
  largeur = 4.2,
  hauteur = 6.2,
  epaisseur = 0.28,
}: {
  z: number;
  couleur: string;
  largeur?: number;
  hauteur?: number;
  epaisseur?: number;
}) => (
  <group position={[0, 0, z]}>
    {/* Haut */}
    <mesh position={[0, hauteur / 2, 0]}>
      <boxGeometry args={[largeur + epaisseur, epaisseur, epaisseur * 1.4]} />
      <meshStandardMaterial color={couleur} emissive={couleur} emissiveIntensity={0.35} roughness={0.3} />
    </mesh>
    {/* Bas */}
    <mesh position={[0, -hauteur / 2, 0]}>
      <boxGeometry args={[largeur + epaisseur, epaisseur, epaisseur * 1.4]} />
      <meshStandardMaterial color={couleur} emissive={couleur} emissiveIntensity={0.25} roughness={0.3} />
    </mesh>
    {/* Gauche */}
    <mesh position={[-largeur / 2, 0, 0]}>
      <boxGeometry args={[epaisseur, hauteur, epaisseur * 1.4]} />
      <meshStandardMaterial color={couleur} emissive={couleur} emissiveIntensity={0.35} roughness={0.3} />
    </mesh>
    {/* Droite */}
    <mesh position={[largeur / 2, 0, 0]}>
      <boxGeometry args={[epaisseur, hauteur, epaisseur * 1.4]} />
      <meshStandardMaterial color={couleur} emissive={couleur} emissiveIntensity={0.35} roughness={0.3} />
    </mesh>
  </group>
);

const SceneTunnel3D = ({ frame, date, accroche }: { frame: number; date: string; accroche: string }) => {
  const texTitre = useMemo(
    () =>
      creerTextureCanvas(900, 260, (ctx, w, h) => {
        ctx.fillStyle = "#ffc61a";
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = "#141414";
        ctx.lineWidth = 22;
        ctx.strokeRect(11, 11, w - 22, h - 22);
        ctx.fillStyle = "#141414";
        ctx.font = "900 132px Roboto, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("QUIZ ACTU", w / 2, h / 2 + 6);
      }),
    [],
  );

  const texDate = useMemo(
    () =>
      creerTextureCanvas(900, 220, (ctx, w, h) => {
        ctx.fillStyle = "#e8374b";
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = "#141414";
        ctx.lineWidth = 18;
        ctx.strokeRect(9, 9, w - 18, h - 18);
        ctx.fillStyle = "#ffffff";
        ctx.font = "900 54px Roboto, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(`ÉDITION DU ${dateLongue(date)}`, w / 2, h / 2 + 4);
      }),
    [date],
  );

  const texAccroche = useMemo(
    () =>
      creerTextureCanvas(960, 560, (ctx, w, h) => {
        ctx.fillStyle = "#fff49c";
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = "#141414";
        ctx.lineWidth = 24;
        ctx.strokeRect(12, 12, w - 24, h - 24);
        ctx.fillStyle = "#141414";
        ctx.font = "900 66px Roboto, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        dessinerTexteMultiLignes(ctx, accroche, w / 2, h / 2 - 36, w - 120, 84);
        ctx.fillStyle = "#b91c1c";
        ctx.font = "900 42px Roboto, sans-serif";
        ctx.fillText("10 QUESTIONS · 3s CHRONO", w / 2, h - 75);
      }),
    [accroche],
  );

  useEffect(
    () => () => {
      texTitre.dispose();
      texDate.dispose();
      texAccroche.dispose();
    },
    [texTitre, texDate, texAccroche],
  );

  // Progression non linéaire : on traverse Arche 1 → Arche 2 → on ralentit sur l'Accroche → rush final dans le portail
  const camZ = interpolate(
    frame,
    [0, 28, 56, 78, 104],
    [11.2, 5.2, -1.6, -5.8, -16.8],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );
  const roll = Math.sin(frame * 0.09) * 0.045;
  const fov = interpolate(frame, [78, 104], [52, 74], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.in(Easing.quad) });

  // Les panneaux s'écartent vers le haut juste avant qu'on les traverse pour ne pas masquer la suite
  const levTitre = interpolate(frame, [16, 30], [0, 3.6], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.in(Easing.cubic) });
  const levDate = interpolate(frame, [42, 56], [0, 3.6], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.in(Easing.cubic) });
  const echelleAccroche = interpolate(frame, [84, 100], [1, 1.8], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  const couleursArches = ["#ffc61a", "#2563eb", "#e8374b", "#7c3aed", "#16a34a", "#f97316", "#ffc61a"];

  return (
    <>
      <color attach="background" args={["#0f1526"]} />
      <fog attach="fog" args={["#0f1526", 8, 28]} />
      <ambientLight intensity={0.7} />
      <pointLight position={[0, 1.5, camZ - 2]} intensity={25} color="#fff7d6" />
      <directionalLight position={[4, 6, 8]} intensity={0.9} />
      <ControleCamera pos={[Math.sin(frame * 0.06) * 0.2, Math.cos(frame * 0.05) * 0.12, camZ]} cible={[0, 0, camZ - 10]} fov={fov} roll={roll} />

      {/* Enfilade d'arches 3D lumineuses */}
      {couleursArches.map((col, i) => (
        <Arche3D key={i} z={6 - i * 3.8} couleur={col} />
      ))}

      {/* Rails lumineux au sol et plafond pour l'effet vitesse */}
      {[-1.6, 1.6].map((x) => (
        <group key={x}>
          <mesh position={[x, -3.05, -6]}>
            <boxGeometry args={[0.08, 0.08, 32]} />
            <meshStandardMaterial color="#ffc61a" emissive="#ffc61a" emissiveIntensity={0.6} />
          </mesh>
          <mesh position={[x, 3.05, -6]}>
            <boxGeometry args={[0.08, 0.08, 32]} />
            <meshStandardMaterial color="#38bdf8" emissive="#38bdf8" emissiveIntensity={0.5} />
          </mesh>
        </group>
      ))}

      {/* Panneau 1 : QUIZ ACTU (Arche 1) */}
      <mesh position={[0, 0.6 + levTitre, 5.8]}>
        <boxGeometry args={[3.4, 0.98, 0.16]} />
        <meshStandardMaterial map={texTitre} roughness={0.4} />
      </mesh>

      {/* Panneau 2 : DATE (Arche 2) */}
      <mesh position={[0, 0.4 + levDate, -1.6]}>
        <boxGeometry args={[3.5, 0.86, 0.14]} />
        <meshStandardMaterial map={texDate} roughness={0.4} />
      </mesh>

      {/* Panneau 3 : ACCROCHE (Arche 3) */}
      <mesh position={[0, 0.35, -10.2]} scale={[echelleAccroche, echelleAccroche, 1]}>
        <boxGeometry args={[3.6, 2.1, 0.18]} />
        <meshStandardMaterial map={texAccroche} roughness={0.4} />
      </mesh>

      {/* Portail final lumineux couleur papier Question 1 */}
      <mesh position={[0, 0, -18.5]}>
        <planeGeometry args={[8, 12]} />
        <meshBasicMaterial color="#f4ead5" />
      </mesh>
    </>
  );
};

export const ProtoIntro2Tunnel = ({ date = DATE_DEFAUT, accroche = ACCROCHE_DEFAUT }: PropsProtoIntro3D) => {
  usePolicesPretes();
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();

  const entreePigeon = spring({ frame: Math.max(0, frame - 6), fps, config: { damping: 12, stiffness: 170 } });
  const rush = interpolate(frame, [88, 104], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.in(Easing.cubic) });

  return (
    <AbsoluteFill style={{ background: "#0f1526" }}>
      <ThreeCanvas width={width} height={height}>
        <SceneTunnel3D frame={frame} date={date} accroche={accroche} />
      </ThreeCanvas>

      {/* Pigeon au premier plan qui fonce avec la caméra */}
      <div
        style={{
          position: "absolute",
          left: MARGE_GAUCHE + 230,
          top: interpolate(entreePigeon, [0, 1], [1580, 1230]) + Math.sin(frame * 0.25) * 14 + rush * 420,
          transform: `rotate(${Math.sin(frame * 0.15) * 4}deg) scale(${1 + rush * 0.4})`,
          opacity: 1 - rush,
          pointerEvents: "none",
        }}
      >
        <Mascotte
          x={0}
          y={0}
          taille={390}
          etat={frame < 16 ? "salut" : frame % 10 < 5 ? "parle" : "content"}
          ouverture={frame % 10 < 5 ? 0.7 : 0.1}
          tenue={choisirTenue(date)}
        />
      </div>

      {rush > 0 ? <AbsoluteFill style={{ background: "#f4ead5", opacity: rush, pointerEvents: "none" }} /> : null}
    </AbsoluteFill>
  );
};

/* ============================================================================
 * PROTO 3 : « Dans l'Écran du Studio » (TV / Borne 3D)
 * ========================================================================== */

const SceneStudio3D = ({ frame, fps, date, accroche }: { frame: number; fps: number; date: string; accroche: string }) => {
  const texEcran = useMemo(
    () =>
      creerTextureCanvas(1024, 1400, (ctx, w, h) => {
        ctx.fillStyle = "#f4ead5";
        ctx.fillRect(0, 0, w, h);

        // Trame papier
        ctx.fillStyle = "rgba(20,20,20,0.06)";
        for (let x = 28; x < w; x += 38) {
          for (let y = 28; y < h; y += 38) {
            ctx.beginPath();
            ctx.arc(x, y, 4, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Badge LIVE + DATE
        ctx.fillStyle = "#e8374b";
        ctx.fillRect(54, 62, w - 108, 84);
        ctx.strokeStyle = "#141414";
        ctx.lineWidth = 10;
        ctx.strokeRect(54, 62, w - 108, 84);
        ctx.fillStyle = "#ffffff";
        ctx.font = "900 38px Roboto, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(`● LIVE · ${dateLongue(date)}`, w / 2, 106);

        // Encart accroche
        ctx.fillStyle = "#fff49c";
        ctx.fillRect(62, 220, w - 124, 520);
        ctx.strokeStyle = "#141414";
        ctx.lineWidth = 14;
        ctx.strokeRect(62, 220, w - 124, 520);
        ctx.fillStyle = "#141414";
        ctx.font = "900 68px Roboto, sans-serif";
        dessinerTexteMultiLignes(ctx, accroche, w / 2, 480, w - 200, 88);

        // Sous-titre
        ctx.fillStyle = "#2563eb";
        ctx.fillRect(110, 810, w - 220, 96);
        ctx.strokeStyle = "#141414";
        ctx.lineWidth = 10;
        ctx.strokeRect(110, 810, w - 220, 96);
        ctx.fillStyle = "#ffffff";
        ctx.font = "900 42px Roboto, sans-serif";
        ctx.fillText("10 QUESTIONS · 3s CHRONO", w / 2, 860);

        // 4 boutons QCM décoratifs en bas de l'écran (teasing de la Q1)
        const cols = ["#2563eb", "#16a34a", "#7c3aed", "#ea580c"];
        const noms = ["FRANCE", "MONDE", "TECH", "INSOLITE"];
        for (let i = 0; i < 4; i++) {
          const bx = i % 2 === 0 ? 74 : w / 2 + 18;
          const by = i < 2 ? 980 : 1140;
          ctx.fillStyle = cols[i];
          ctx.fillRect(bx, by, w / 2 - 92, 120);
          ctx.strokeStyle = "#141414";
          ctx.lineWidth = 10;
          ctx.strokeRect(bx, by, w / 2 - 92, 120);
          ctx.fillStyle = "#ffffff";
          ctx.font = "900 40px Roboto, sans-serif";
          ctx.fillText(noms[i], bx + (w / 2 - 92) / 2, by + 62);
        }
      }),
    [date, accroche],
  );

  const texEnseigne = useMemo(
    () =>
      creerTextureCanvas(768, 220, (ctx, w, h) => {
        ctx.fillStyle = "#ffc61a";
        ctx.fillRect(0, 0, w, h);
        ctx.strokeStyle = "#141414";
        ctx.lineWidth = 20;
        ctx.strokeRect(10, 10, w - 20, h - 20);
        ctx.fillStyle = "#141414";
        ctx.font = "900 116px Roboto, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("QUIZ ACTU", w / 2, h / 2 + 6);
      }),
    [],
  );

  useEffect(
    () => () => {
      texEcran.dispose();
      texEnseigne.dispose();
    },
    [texEcran, texEnseigne],
  );

  const arrivee = spring({ frame, fps, config: { damping: 14, stiffness: 120 } });
  const alignement = interpolate(frame, [28, 66], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.inOut(Easing.cubic) });
  const plongee = interpolate(frame, [68, 103], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.in(Easing.exp) });

  // Caméra : plan 3/4 studio → face à l'écran → plongée à travers la vitre
  const camX = interpolate(arrivee, [0, 1], [4.2, 2.2]) * (1 - alignement);
  const camY = interpolate(arrivee, [0, 1], [1.4, 0.35]) * (1 - alignement) + interpolate(plongee, [0, 1], [0, -0.05]);
  const camZ =
    interpolate(arrivee, [0, 1], [11.2, 8.2]) * (1 - alignement) +
    interpolate(alignement, [0, 1], [0, 6.4]) * (1 - plongee) +
    interpolate(plongee, [0, 1], [0, 0.65]);
  const fov = interpolate(plongee, [0, 1], [44, 66]);

  return (
    <>
      <color attach="background" args={["#121728"]} />
      <fog attach="fog" args={["#121728", 10, 26]} />
      <ambientLight intensity={0.65} />
      <directionalLight position={[5, 8, 7]} intensity={1.3} color="#fff3d6" />
      <pointLight position={[-4, 3, 5]} intensity={18} color="#3b82f6" />
      <pointLight position={[4, -1, 5]} intensity={14} color="#ffc61a" />
      <ControleCamera pos={[camX, camY, camZ]} cible={[0, 0.1, 0]} fov={fov} />

      {/* Sol du studio + grille */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -3.1, 0]}>
        <planeGeometry args={[30, 30]} />
        <meshStandardMaterial color="#1a2238" roughness={0.4} metalness={0.35} />
      </mesh>
      <gridHelper args={[24, 24, "#ffc61a", "#2b3759"]} position={[0, -3.09, 0]} />

      {/* Borne / TV verticale 3D */}
      <group position={[0, -0.1, 0]}>
        {/* Pied / socle de la borne */}
        <mesh position={[0, -2.7, -0.2]}>
          <boxGeometry args={[3.4, 0.6, 1.9]} />
          <meshStandardMaterial color="#1e293b" roughness={0.5} metalness={0.4} />
        </mesh>

        {/* Caisson principal 3D */}
        <mesh position={[0, 0, -0.55]}>
          <boxGeometry args={[3.8, 5.2, 1.3]} />
          <meshStandardMaterial color="#2563eb" roughness={0.35} metalness={0.25} />
        </mesh>

        {/* Cadre extérieur jaune épais (bezel 3D) */}
        <mesh position={[0, 0, 0.08]}>
          <boxGeometry args={[3.95, 5.35, 0.16]} />
          <meshStandardMaterial color="#ffc61a" roughness={0.3} metalness={0.2} />
        </mesh>

        {/* Intérieur sombre du bezel */}
        <mesh position={[0, 0, 0.15]}>
          <boxGeometry args={[3.55, 4.9, 0.06]} />
          <meshStandardMaterial color="#141414" />
        </mesh>

        {/* Écran lumineux */}
        <mesh position={[0, 0, 0.2]}>
          <planeGeometry args={[3.42, 4.72]} />
          <meshStandardMaterial map={texEcran} emissive="#ffffff" emissiveMap={texEcran} emissiveIntensity={0.22 + plongee * 0.35} roughness={0.2} />
        </mesh>

        {/* Enseigne 3D QUIZ ACTU posée sur le toit de la TV */}
        <group position={[0, 3.18, -0.1]} rotation={[0.06, 0, -0.02]}>
          <mesh position={[0, 0, -0.08]}>
            <boxGeometry args={[3.15, 0.92, 0.24]} />
            <meshStandardMaterial color="#141414" roughness={0.4} />
          </mesh>
          <mesh position={[0, 0, 0.06]}>
            <planeGeometry args={[3.05, 0.86]} />
            <meshStandardMaterial map={texEnseigne} emissive="#ffc61a" emissiveIntensity={0.18} />
          </mesh>
        </group>

        {/* Deux antennes TV rétro 3D sur le dessus */}
        <mesh position={[-0.7, 4.05, -0.3]} rotation={[0, 0, 0.35]}>
          <cylinderGeometry args={[0.03, 0.05, 1.2, 12]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.8} roughness={0.2} />
        </mesh>
        <mesh position={[0.7, 4.05, -0.3]} rotation={[0, 0, -0.35]}>
          <cylinderGeometry args={[0.03, 0.05, 1.2, 12]} />
          <meshStandardMaterial color="#cbd5e1" metalness={0.8} roughness={0.2} />
        </mesh>
        <mesh position={[-0.92, 4.58, -0.3]}>
          <sphereGeometry args={[0.11, 16, 16]} />
          <meshStandardMaterial color="#e8374b" emissive="#e8374b" emissiveIntensity={0.7} />
        </mesh>
        <mesh position={[0.92, 4.58, -0.3]}>
          <sphereGeometry args={[0.11, 16, 16]} />
          <meshStandardMaterial color="#ffc61a" emissive="#ffc61a" emissiveIntensity={0.7} />
        </mesh>
      </group>
    </>
  );
};

export const ProtoIntro3Studio = ({ date = DATE_DEFAUT, accroche = ACCROCHE_DEFAUT }: PropsProtoIntro3D) => {
  usePolicesPretes();
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();

  const entreePigeon = spring({ frame: Math.max(0, frame - 8), fps, config: { damping: 11, stiffness: 165 } });
  const sortiePigeon = interpolate(frame, [66, 90], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.in(Easing.cubic) });
  const flashSortie = interpolate(frame, [95, 104], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ background: "#121728" }}>
      <ThreeCanvas width={width} height={height}>
        <SceneStudio3D frame={frame} fps={fps} date={date} accroche={accroche} />
      </ThreeCanvas>

      <div
        style={{
          position: "absolute",
          left: MARGE_GAUCHE + 230,
          top: interpolate(entreePigeon, [0, 1], [1580, 1220]) + sortiePigeon * 500,
          transform: `scale(${1 + sortiePigeon * 0.5})`,
          opacity: 1 - sortiePigeon,
          pointerEvents: "none",
        }}
      >
        <Mascotte
          x={0}
          y={0}
          taille={390}
          etat={frame < 20 ? "salut" : frame % 12 < 6 ? "parle" : "content"}
          ouverture={frame % 12 < 6 ? 0.65 : 0.1}
          tenue={choisirTenue(date)}
        />
      </div>

      {flashSortie > 0 ? <AbsoluteFill style={{ background: "#f4ead5", opacity: flashSortie, pointerEvents: "none" }} /> : null}
    </AbsoluteFill>
  );
};
