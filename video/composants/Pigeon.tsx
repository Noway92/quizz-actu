import { useId } from "react";
import { random, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { ACCROCHES, type Accessoire, type Accroche } from "../../config/tenues";
import { DESSINS, POINTS } from "./Accessoires";

export type PosePigeon =
  | "neutre"
  | "salut"
  | "parle"
  | "reflechit"
  | "stresse"
  | "montre"
  | "content"
  | "surpris"
  | "penche"
  | "renverse";

type Reglage = {
  aileDroite: number;
  aileGauche: number;
  brasAvant: number;
  tete: number;
  pupilles: [number, number];
  tailleYeux: number;
  sourcils: number;
  bec: number;
  yeuxRieurs?: boolean;
  paupiereHaute?: number;
  joues?: number;
  inclinaison?: number;
  renverse?: boolean;
};

// Au-delà de ces angles, la base d'un membre sort de la silhouette, même avec l'épaule qui la masque.
const LIMITES = { aileDroite: [-110, 115], aileGauche: [-30, 20], brasAvant: [-15, 15], inclinaison: [-25, 25] } as const;
const borner = (valeur: number, [min, max]: readonly [number, number]) => Math.min(max, Math.max(min, valeur));

const REGLAGES: Record<PosePigeon, Reglage> = {
  neutre: { aileDroite: 72, aileGauche: 0, brasAvant: 0, tete: 0, pupilles: [0, 0], tailleYeux: 1, sourcils: 0, bec: 0, joues: 0.42 },
  parle: { aileDroite: 52, aileGauche: -4, brasAvant: -4, tete: -2, pupilles: [4, 4], tailleYeux: 1.02, sourcils: -8, bec: 0.5, joues: 0.52 },
  salut: { aileDroite: -25, aileGauche: -8, brasAvant: 0, tete: -4, pupilles: [6, -6], tailleYeux: 1, sourcils: -12, bec: 0.72, yeuxRieurs: true, joues: 0.68 },
  reflechit: { aileDroite: -100, aileGauche: 0, brasAvant: 0, tete: -7, pupilles: [-14, -6], tailleYeux: 0.96, sourcils: -10, bec: 0, paupiereHaute: 0.28, joues: 0.25 },
  stresse: { aileDroite: 80, aileGauche: 10, brasAvant: 6, tete: 3, pupilles: [-6, 2], tailleYeux: 1.12, sourcils: -20, bec: 0.3, joues: 0.15 },
  montre: { aileDroite: 0, aileGauche: 0, brasAvant: 0, tete: 0, pupilles: [16, -12], tailleYeux: 1.02, sourcils: -6, bec: 0.75, joues: 0.55 },
  content: { aileDroite: -45, aileGauche: -25, brasAvant: -10, tete: -5, pupilles: [0, 0], tailleYeux: 1, sourcils: -14, bec: 0.95, yeuxRieurs: true, joues: 0.75 },
  surpris: { aileDroite: 40, aileGauche: -18, brasAvant: -6, tete: 4, pupilles: [0, 0], tailleYeux: 1.18, sourcils: -32, bec: 0.88, joues: 0.25 },
  penche: { aileDroite: 58, aileGauche: 0, brasAvant: 0, tete: 2, pupilles: [12, -8], tailleYeux: 1.02, sourcils: -8, bec: 0.12, inclinaison: 14, joues: 0.48 },
  renverse: { aileDroite: 20, aileGauche: -25, brasAvant: -10, tete: 0, pupilles: [0, 16], tailleYeux: 1.06, sourcils: -16, bec: 0.95, renverse: true, joues: 0.5 },
};

const TRAIT = "#101B3B";
const CORPS =
  "M610 100 C790 100 880 235 885 420 C888 500 905 565 925 645 C950 765 930 900 840 970 C760 1030 520 1035 420 990 C330 950 312 830 330 700 C340 620 345 560 345 430 C345 235 440 100 610 100 Z";

const Oeil = ({
  idClip,
  cx,
  cy,
  rx,
  ry,
  pupille,
  echelle,
  ferme,
  rieur,
  paupiereHaute = 0,
  irisContracte = false,
}: {
  idClip: string;
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  pupille: [number, number];
  echelle: number;
  ferme: boolean;
  rieur: boolean;
  paupiereHaute?: number;
  irisContracte?: boolean;
}) => {
  if (rieur) {
    return (
      <g>
        <path
          d={`M${cx - rx * 0.78} ${cy + 16} Q${cx} ${cy - ry * 0.85} ${cx + rx * 0.78} ${cy + 16}`}
          fill="none"
          stroke={TRAIT}
          strokeWidth={17}
          strokeLinecap="round"
        />
        <path
          d={`M${cx + rx * 0.74} ${cy + 12} L${cx + rx * 0.96} ${cy + 2}`}
          fill="none"
          stroke={TRAIT}
          strokeWidth={10}
          strokeLinecap="round"
        />
      </g>
    );
  }
  if (ferme) {
    return (
      <path
        d={`M${cx - rx * 0.84} ${cy + 2} Q${cx} ${cy + 26} ${cx + rx * 0.84} ${cy + 2}`}
        fill="none"
        stroke={TRAIT}
        strokeWidth={14}
        strokeLinecap="round"
      />
    );
  }

  const facteurIris = irisContracte ? 0.76 : 1;
  const rxIris = (rx * 0.62 * facteurIris) / Math.max(1, echelle * 0.96);
  const ryIris = (ry * 0.64 * facteurIris) / Math.max(1, echelle * 0.96);
  const [dx, dy] = pupille;
  const px = cx + rx * 0.2 + dx;
  const py = cy + 6 + dy;

  return (
    <g transform={`translate(${cx} ${cy}) scale(${echelle}) translate(${-cx} ${-cy})`}>
      <defs>
        <clipPath id={idClip}>
          <ellipse cx={cx} cy={cy} rx={rx - 2} ry={ry - 2} />
        </clipPath>
      </defs>
      {/* Blanc de l'œil légèrement ombré en haut pour le volume */}
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="#FFFFFF" />
      <g clipPath={`url(#${idClip})`} stroke="none">
        <ellipse cx={cx} cy={cy - ry * 0.85} rx={rx * 1.15} ry={ry * 0.45} fill="#DCE7F5" opacity={0.65} />
        {/* Iris bleu-nuit profond + halo lumineux */}
        <ellipse cx={px} cy={py} rx={rxIris} ry={ryIris} fill="#1E3A6E" />
        <ellipse cx={px} cy={py + ryIris * 0.18} rx={rxIris * 0.78} ry={ryIris * 0.72} fill="#3161A8" opacity={0.65} />
        {/* Pupille */}
        <ellipse cx={px} cy={py - ryIris * 0.04} rx={rxIris * 0.68} ry={ryIris * 0.72} fill={TRAIT} />
        {/* Double reflet spéculaire vivant */}
        <circle cx={px - rxIris * 0.36} cy={py - ryIris * 0.38} r={rx * 0.2} fill="#FFFFFF" />
        <circle cx={px + rxIris * 0.36} cy={py + ryIris * 0.32} r={rx * 0.085} fill="#FFFFFF" opacity={0.92} />
        {/* Paupière supérieure expressive (réfléchit) */}
        {paupiereHaute > 0 ? (
          <g>
            <rect
              x={cx - rx - 10}
              y={cy - ry - 10}
              width={rx * 2 + 20}
              height={ry * 2 * paupiereHaute + 12}
              fill="#9CBCE4"
            />
            <line
              x1={cx - rx - 6}
              y1={cy - ry + ry * 2 * paupiereHaute + 2}
              x2={cx + rx + 6}
              y2={cy - ry + ry * 2 * paupiereHaute + 2}
              stroke={TRAIT}
              strokeWidth={11}
            />
          </g>
        ) : null}
      </g>
      {/* Contour propre par-dessus */}
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="none" stroke={TRAIT} strokeWidth={12} />
    </g>
  );
};

/**
 * Pigeon 2D illustré (calques animés + volume cel-shading + collier irisé + physique ressort).
 * `ouverture` (0 à 1) pilote le bec ; `decoupePapier` ajoute le bord blanc d'autocollant + ombre chaude (intro 2.5D).
 */
export const Pigeon = ({
  pose,
  taille = 300,
  ouverture,
  accessoires = [],
  accessoiresStables = [],
  decoupePapier = false,
  style,
}: {
  pose: PosePigeon;
  taille?: number;
  ouverture?: number;
  accessoires?: Accessoire[];
  accessoiresStables?: Accessoire[];
  decoupePapier?: boolean;
  style?: React.CSSProperties;
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame, fps, config: { damping: 9, stiffness: 165 } });

  const porte = (accroche: Accroche) =>
    accessoires
      .filter((a) => ACCROCHES[a] === accroche)
      .map((a) => {
        const [x, y] = POINTS[accroche];
        return (
          <g key={a} transform={`translate(${x} ${y}) scale(${accessoiresStables.includes(a) ? 1 : pop})`}>
            {DESSINS[a]}
          </g>
        );
      });

  const idClip = useId().replace(/:/g, "");
  const r = REGLAGES[pose];

  // Temps dérivé de fps (jamais de nombres magiques dépendants d'une cadence fixe)
  const t = frame / fps;

  // Respiration organique avec conservation de volume (squash & stretch subtil ancré aux pattes)
  const ondeResp = Math.sin(t * 2.4);
  const bec = ouverture ?? (pose === "parle" ? 0.16 + Math.abs(Math.sin(t * 11.5)) * 0.82 : r.bec);
  const impulsionParole = bec > 0.15 ? (bec - 0.15) * 0.032 : 0;

  // Saut joyeux avec squash & stretch réel (écrasement à l'atterrissage, étirement au sommet)
  const phaseSaut = pose === "content" ? Math.abs(Math.sin(t * 5.2)) : 0;
  const saut = pose === "content" ? -phaseSaut * 74 : 0;
  const stretchSautY = pose === "content" ? (phaseSaut - 0.35) * 0.09 : 0;
  const scaleY = 1 + ondeResp * 0.015 + impulsionParole + stretchSautY;
  const scaleX = 1 - ondeResp * 0.01 - impulsionParole * 0.65 - stretchSautY * 0.65;

  // Clignement naturel (cycle irrégulier toutes les ~3.2 s + parfois double clignement)
  const cycleClign = frame % Math.round(fps * 3.3);
  const clignement =
    !r.yeuxRieurs &&
    pose !== "surpris" &&
    (cycleClign > Math.round(fps * 3.12) ||
      (Math.floor(frame / Math.round(fps * 3.3)) % 3 === 1 &&
        cycleClign > Math.round(fps * 2.86) &&
        cycleClign < Math.round(fps * 2.98)));

  const tremble = pose === "stresse" ? Math.sin(t * 52) * 5.5 : 0;
  const coucou = pose === "salut" ? Math.sin(t * 8.2) * 16 : 0;
  const battement = pose === "content" ? Math.sin(t * 10.5) * 14 : pose === "parle" ? bec * 8 : 0;
  const hochement =
    pose === "parle"
      ? Math.sin(t * 4.5) * 3.2 - bec * 2.5
      : pose === "reflechit"
        ? Math.sin(t * 1.6) * 2.2
        : Math.sin(t * 2.1) * 1.1;
  // Follow-through sur la houppette : suit la tête avec un léger retard de phase
  const hochementTouffe =
    pose === "parle"
      ? Math.sin(t * 4.5 - 0.5) * 4.8 - bec * 3.8
      : Math.sin(t * 2.1 - 0.5) * 2.2;

  const angleBec = -22 + bec * 34;
  const aileDroite = borner(r.aileDroite + coucou + battement, LIMITES.aileDroite);
  const aileGauche = borner(r.aileGauche - battement * 0.8, LIMITES.aileGauche);
  const brasAvant = borner(r.brasAvant + Math.sin(t * 2.4 - 0.4) * 1.8, LIMITES.brasAvant);
  const inclinaison = borner(
    (r.inclinaison ?? 0) + (r.inclinaison ? Math.sin(t * 2.0) * 3 : Math.sin(t * 1.5) * 1.0),
    LIMITES.inclinaison,
  );
  const balancier = r.renverse ? Math.sin(t * 3.1) * 8 : 0;
  const retournement = r.renverse ? `rotate(${balancier} 627 40) rotate(180 627 600)` : "";
  const surSol = accessoires.some((a) => ACCROCHES[a] === "sol");
  const posPigeon = surSol ? "translate(600 865) scale(0.76) translate(-600 -1140)" : "";

  return (
    <svg viewBox="0 0 1254 1254" width={taille} height={taille} style={style}>
      <defs>
        <clipPath id={`corps-${idClip}`}>
          <path d={CORPS} />
        </clipPath>
        <clipPath id={`epaule-${idClip}`}>
          <circle cx="850" cy="615" r="118" />
        </clipPath>

        {/* Dégradés d'illustration douce (lumière matinale haut-gauche) */}
        <linearGradient id={`plume-${idClip}`} x1="18%" y1="8%" x2="86%" y2="92%">
          <stop offset="0%" stopColor="#CBE1F8" />
          <stop offset="48%" stopColor="#9DBCE6" />
          <stop offset="100%" stopColor="#7296CD" />
        </linearGradient>
        <linearGradient id={`aile-${idClip}`} x1="12%" y1="10%" x2="88%" y2="90%">
          <stop offset="0%" stopColor="#BCD6F4" />
          <stop offset="65%" stopColor="#8FB1DE" />
          <stop offset="100%" stopColor="#6B8DC2" />
        </linearGradient>
        <linearGradient id={`collier-vert-${idClip}`} x1="0%" y1="0%" x2="100%" y2="20%">
          <stop offset="0%" stopColor="#2DD4BF" />
          <stop offset="55%" stopColor="#34D399" />
          <stop offset="100%" stopColor="#10B981" />
        </linearGradient>
        <linearGradient id={`collier-violet-${idClip}`} x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#C084FC" />
          <stop offset="55%" stopColor="#A855F7" />
          <stop offset="100%" stopColor="#7C3AED" />
        </linearGradient>
        <linearGradient id={`bec-${idClip}`} x1="15%" y1="0%" x2="85%" y2="100%">
          <stop offset="0%" stopColor="#FFE066" />
          <stop offset="55%" stopColor="#FFC61A" />
          <stop offset="100%" stopColor="#E69500" />
        </linearGradient>
        <linearGradient id={`patte-${idClip}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFD23F" />
          <stop offset="100%" stopColor="#EB8A1C" />
        </linearGradient>
        <linearGradient id={`sacoche-${idClip}`} x1="10%" y1="0%" x2="85%" y2="100%">
          <stop offset="0%" stopColor="#FA5D3D" />
          <stop offset="55%" stopColor="#EA3F22" />
          <stop offset="100%" stopColor="#B82510" />
        </linearGradient>

        {/* Filtre optionnel d'autocollant découpé 2.5D (bord blanc + ombre portée chaude) */}
        {decoupePapier ? (
          <filter id={`sticker-${idClip}`} x="-16%" y="-16%" width="132%" height="136%">
            <feMorphology in="SourceAlpha" result="dilate" operator="dilate" radius="20" />
            <feFlood floodColor="#FFFDF7" result="blanc" />
            <feComposite in="blanc" in2="dilate" operator="in" result="bordBlanc" />
            <feDropShadow in="bordBlanc" dx="14" dy="22" stdDeviation="16" floodColor="#2B1A0D" floodOpacity="0.42" result="ombre" />
            <feMerge>
              <feMergeNode in="ombre" />
              <feMergeNode in="bordBlanc" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        ) : null}
      </defs>

      {r.renverse || decoupePapier ? null : (
        <ellipse
          cx="600"
          cy={surSol ? 1232 : 1152}
          rx={Math.max(120, (surSol ? 215 : 305) + saut * 0.9)}
          ry="24"
          fill="rgba(16,27,59,0.20)"
        />
      )}

      <g filter={decoupePapier ? `url(#sticker-${idClip})` : undefined}>
        <g transform={retournement}>
          <g stroke={TRAIT} strokeWidth={12} strokeLinejoin="round" strokeLinecap="round">
            {porte("sol")}
            <g transform={`translate(${tremble} ${saut}) ${posPigeon}`}>
              {/* Pattes avec dégradé chaud */}
              <g id="pattes">
                <path
                  d="M450 980 L498 980 L494 1072 C520 1085 528 1118 500 1140 C470 1160 428 1158 402 1138 C380 1150 350 1150 330 1134 C305 1140 285 1125 295 1105 C320 1070 400 1062 446 1068 Z"
                  fill={`url(#patte-${idClip})`}
                />
                <path
                  d="M478 984 L494 984 L492 1066 L476 1066 Z M300 1118 C330 1128 370 1132 402 1126 C440 1146 480 1144 508 1124 C506 1134 500 1140 500 1140 C470 1160 428 1158 402 1138 C380 1150 350 1150 330 1134 C312 1138 300 1130 300 1118 Z"
                  fill="#CC740F"
                  opacity={0.45}
                  stroke="none"
                />
                <path d="M330 1134 C342 1114 362 1100 386 1092 M402 1138 C408 1116 424 1100 446 1092" fill="none" strokeWidth={9} />

                <path
                  d="M658 990 L708 990 L708 1066 C760 1060 840 1070 870 1100 C885 1122 868 1140 845 1134 C825 1150 795 1150 775 1138 C750 1158 705 1158 680 1138 C655 1118 652 1090 662 1070 Z"
                  fill={`url(#patte-${idClip})`}
                />
                <path
                  d="M690 994 L704 994 L704 1064 L690 1064 Z M666 1112 C700 1132 740 1132 775 1124 C805 1134 845 1130 876 1116 C876 1128 866 1138 845 1134 C825 1150 795 1150 775 1138 C750 1158 705 1158 680 1138 C670 1130 666 1122 666 1112 Z"
                  fill="#CC740F"
                  opacity={0.45}
                  stroke="none"
                />
                <path d="M775 1138 C770 1116 756 1100 736 1092 M845 1134 C832 1114 812 1100 790 1092" fill="none" strokeWidth={9} />
              </g>

              {/* Pivot bas-centre sur les pattes (600, 1020) pour un vrai squash & stretch organique */}
              <g transform={`rotate(${inclinaison} 600 1020) translate(600 1020) scale(${scaleX} ${scaleY}) translate(-600 -1020)`}>
                {porte("dos")}

                {/* Aile gauche (arrière-plan) avec barres alaires de pigeon */}
                <g id="aile-gauche" transform={`rotate(${aileGauche} 360 760)`}>
                  <path
                    d="M360 680 C300 650 200 650 110 672 C70 690 78 732 120 742 C76 762 82 804 122 812 C86 834 104 874 152 876 C222 880 300 870 360 860 Z"
                    fill={`url(#aile-${idClip})`}
                  />
                  <path d="M250 674 C230 735 232 805 256 868" fill="none" stroke="#5372A8" strokeWidth={18} opacity={0.55} />
                  <path d="M120 742 C180 744 250 750 310 754 M122 812 C180 816 250 818 310 816" fill="none" strokeWidth={9} />
                </g>

                {/* Houppette avec léger retard de phase (follow-through) */}
                <g id="touffe" transform={`rotate(${r.tete + hochementTouffe} 640 480)`}>
                  <path
                    d="M476 188 C432 124 468 78 525 96 C512 52 562 30 598 70 C618 42 664 52 658 112 Z"
                    fill={`url(#plume-${idClip})`}
                  />
                  <path d="M524 108 C532 80 554 68 576 80" fill="none" stroke="#E8F3FF" strokeWidth={8} opacity={0.85} />
                </g>

                {/* Corps principal avec volume, ventre clair, collier irisé de pigeon et lumière de bord */}
                <g id="corps">
                  <path d={CORPS} fill={`url(#plume-${idClip})`} />
                  <g clipPath={`url(#corps-${idClip})`} stroke="none">
                    {/* Poitrail / ventre lumineux */}
                    <ellipse cx="565" cy="760" rx="225" ry="265" fill="#E3EFFB" opacity={0.65} />
                    {/* Petits chevrons de plumes délicats sur le poitrail */}
                    <g fill="none" stroke="#85A6D6" strokeWidth={7} strokeLinecap="round" opacity={0.55}>
                      <path d="M520 620 Q545 636 570 620" />
                      <path d="M605 645 Q628 660 650 645" />
                      <path d="M552 686 Q576 702 600 686" />
                    </g>
                    {/* Collier irisé signature du pigeon (vert émeraude + touche violette) */}
                    <path
                      d="M325 468 C465 534 735 532 910 460 L918 518 C742 590 462 592 320 526 Z"
                      fill={`url(#collier-vert-${idClip})`}
                      opacity={0.72}
                    />
                    <path
                      d="M322 518 C466 582 742 580 916 510 L924 552 C746 620 464 622 318 556 Z"
                      fill={`url(#collier-violet-${idClip})`}
                      opacity={0.44}
                    />
                    {/* Filet brillant sur le collier */}
                    <path
                      d="M375 492 C505 544 715 542 862 486"
                      fill="none"
                      stroke="#D1FAE5"
                      strokeWidth={9}
                      strokeLinecap="round"
                      opacity={0.7}
                    />
                    {/* Ombre de volume douce côté droit et bas */}
                    <path
                      d="M980 560 C980 860 860 1040 610 1040 L480 1040 C695 1005 828 916 868 748 C884 684 886 618 864 548 Z"
                      fill="#6283BC"
                      opacity={0.48}
                    />
                    {/* Lumière de bord matinale en haut-gauche */}
                    <path
                      d="M368 430 C366 250 454 128 604 122"
                      fill="none"
                      stroke="#F0F7FF"
                      strokeWidth={16}
                      strokeLinecap="round"
                      opacity={0.78}
                    />
                  </g>
                  <path d={CORPS} fill="none" />
                </g>

                {/* Aile droite articulée (pointe, salue, tient les objets) */}
                <g id="aile-droite" transform={`rotate(${aileDroite} 860 610)`}>
                  <path
                    d="M878 520 C960 468 1070 410 1160 386 C1196 378 1206 412 1180 432 C1150 456 1112 480 1092 496 C1140 496 1150 532 1110 556 C1082 574 1062 584 1042 594 C1082 606 1082 646 1040 666 C1000 690 950 704 905 712 C850 700 810 600 878 520 Z"
                    fill={`url(#aile-${idClip})`}
                  />
                  {/* Barre alaire sombre caractéristique */}
                  <path d="M926 516 C978 552 1006 602 1008 660" fill="none" stroke="#5372A8" strokeWidth={20} opacity={0.5} />
                  <path
                    d="M1040 666 C1000 690 950 704 905 712 L896 640 C960 640 1010 650 1040 666 Z"
                    fill="#6283BC"
                    opacity={0.45}
                    stroke="none"
                  />
                  <path d="M1092 496 C1040 512 990 532 945 552 M1042 594 C1000 606 960 620 925 634" fill="none" strokeWidth={9} />
                  {porte("mainDroite")}
                </g>

                {/* Épaule : le corps redessiné par-dessus la base de l'aile pour une articulation toujours propre */}
                <g id="epaule" clipPath={`url(#epaule-${idClip})`}>
                  <path d={CORPS} fill={`url(#plume-${idClip})`} stroke="none" />
                  <g clipPath={`url(#corps-${idClip})`} stroke="none">
                    <path
                      d="M325 468 C465 534 735 532 910 460 L918 518 C742 590 462 592 320 526 Z"
                      fill={`url(#collier-vert-${idClip})`}
                      opacity={0.72}
                    />
                    <path
                      d="M322 518 C466 582 742 580 916 510 L924 552 C746 620 464 622 318 556 Z"
                      fill={`url(#collier-violet-${idClip})`}
                      opacity={0.44}
                    />
                    <path
                      d="M980 560 C980 860 860 1040 610 1040 L480 1040 C695 1005 828 916 868 748 C884 684 886 618 864 548 Z"
                      fill="#6283BC"
                      opacity={0.48}
                    />
                  </g>
                  <path d={CORPS} fill="none" />
                </g>

                {/* Journal roulé dans la sacoche */}
                <g id="bras-avant" transform={`rotate(${brasAvant} 520 640)`}>
                  <g id="journal" transform="rotate(-30 270 600)">
                    <rect x="205" y="470" width="130" height="280" rx="12" fill="#FFF8E8" />
                    <rect x="285" y="474" width="46" height="272" rx="6" fill="#EADCC1" stroke="none" />
                    <ellipse cx="270" cy="470" rx="66" ry="24" fill="#FFFDF7" />
                    <path d="M270 470 m-34 0 a34 12 0 1 1 58 6 a18 7 0 1 1 -26 -4" fill="none" strokeWidth={8} />
                    <rect x="228" y="514" width="84" height="16" rx="3" fill="#E8374B" stroke="none" />
                    <path
                      d="M230 552 L310 552 M230 584 L298 584 M230 616 L308 616 M230 648 L292 648"
                      fill="none"
                      stroke="#22408A"
                      strokeWidth={9}
                    />
                  </g>
                </g>

                {/* Sacoche PRESSE en toile rouge corail détaillée */}
                <g id="sacoche">
                  <path d="M200 720 C188 760 186 850 198 900 L222 908 L228 712 Z" fill="#1E3A8A" />
                  <path
                    d="M222 700 C300 682 560 690 632 716 C672 740 672 820 665 880 C655 960 600 1000 520 1005 C430 1010 320 1005 262 985 C206 960 196 880 202 800 C204 750 208 715 222 700 Z"
                    fill={`url(#sacoche-${idClip})`}
                  />
                  <path
                    d="M240 960 C300 990 400 998 500 996 C570 994 620 975 645 945 C540 975 360 975 240 960 Z"
                    fill="#961D0D"
                    opacity={0.65}
                    stroke="none"
                  />
                  <path d="M238 742 C232 790 232 840 240 888" fill="none" stroke="#FFA089" strokeWidth={14} opacity={0.75} />
                  <path
                    d="M244 722 C330 708 560 714 618 736 C646 756 648 820 644 876 C636 940 596 974 520 982 C440 988 340 984 278 968"
                    fill="none"
                    stroke="#FFD2C4"
                    strokeWidth={5}
                    strokeDasharray="16 12"
                  />
                  <path d="M215 930 C320 962 470 970 650 930" fill="none" strokeWidth={9} />
                  <g transform="translate(22 0) rotate(-8 505 845)">
                    <rect x="383" y="803" width="260" height="98" rx="8" fill="rgba(16,27,59,0.28)" stroke="none" />
                    <rect x="375" y="795" width="260" height="98" rx="8" fill="#FFFDF7" />
                    <text
                      x="505"
                      y="863"
                      textAnchor="middle"
                      fontFamily="'Roboto','Arial Black',sans-serif"
                      fontWeight={900}
                      fontSize={64}
                      fill={TRAIT}
                      stroke="none"
                      textLength={216}
                      lengthAdjust="spacingAndGlyphs"
                    >
                      PRESSE
                    </text>
                  </g>
                </g>

                {/* Bretelle avec boucle dorée */}
                <g id="bretelle">
                  <path d="M862 488 L896 546 L642 760 L600 716 Z" fill={`url(#sacoche-${idClip})`} />
                  <path d="M868 510 L612 726 M886 540 L634 752" fill="none" stroke="#FFD2C4" strokeWidth={5} strokeDasharray="16 12" />
                  <rect
                    x="742"
                    y="588"
                    width="58"
                    height="36"
                    rx="8"
                    fill="#FFC61A"
                    transform="rotate(-40 771 606)"
                  />
                </g>

                {porte("torse")}
                {porte("cou")}

                {/* Aile avant posée sur la sacoche */}
                <g id="bras-avant-aile" transform={`rotate(${brasAvant} 520 640)`}>
                  <path
                    d="M262 790 C250 710 330 615 440 585 C520 565 580 615 562 680 C552 720 520 750 480 770 C478 800 462 818 440 816 C434 838 414 850 396 842 C388 862 366 870 348 860 C338 876 312 878 296 864 C272 850 262 820 262 790 Z"
                    fill={`url(#aile-${idClip})`}
                  />
                  <path
                    d="M296 864 C272 850 262 820 262 790 C262 760 270 735 285 712 C290 770 320 820 348 860 C338 876 312 878 296 864 Z"
                    fill="#6283BC"
                    opacity={0.45}
                    stroke="none"
                  />
                  <path d="M352 652 C398 616 462 598 518 610" fill="none" stroke="#E8F3FF" strokeWidth={10} opacity={0.7} />
                  <path
                    d="M440 816 C438 800 444 785 456 776 M396 842 C396 822 402 806 414 796 M348 860 C350 840 356 826 366 816"
                    fill="none"
                    strokeWidth={9}
                  />
                  {porte("mainGauche")}
                </g>

                {/* Tête expressive : yeux détaillés, joues rosées, sourcils, bec avec cire nasale */}
                <g id="tete" transform={`rotate(${r.tete + hochement} 640 480)`}>
                  {/* Joues rosées sympathiques */}
                  {r.joues ? (
                    <g stroke="none" opacity={r.joues}>
                      <ellipse cx="470" cy="414" rx="44" ry="24" fill="#FF7E9D" />
                      <ellipse cx="786" cy="376" rx="34" ry="20" fill="#FF7E9D" />
                    </g>
                  ) : null}

                  <Oeil
                    idClip={`oeil-g-${idClip}`}
                    cx={540}
                    cy={328}
                    rx={80}
                    ry={92}
                    pupille={r.pupilles}
                    echelle={r.tailleYeux}
                    ferme={clignement}
                    rieur={!!r.yeuxRieurs}
                    paupiereHaute={r.paupiereHaute}
                    irisContracte={pose === "surpris" || pose === "stresse"}
                  />
                  <Oeil
                    idClip={`oeil-d-${idClip}`}
                    cx={738}
                    cy={292}
                    rx={68}
                    ry={79}
                    pupille={r.pupilles}
                    echelle={r.tailleYeux}
                    ferme={clignement}
                    rieur={!!r.yeuxRieurs}
                    paupiereHaute={r.paupiereHaute}
                    irisContracte={pose === "surpris" || pose === "stresse"}
                  />

                  <g transform={`translate(0 ${r.sourcils})`}>
                    <path
                      id="sourcil-gauche"
                      d={
                        pose === "stresse" || pose === "reflechit"
                          ? "M474 206 C500 188 542 194 576 214"
                          : "M474 222 C494 188 536 176 576 186"
                      }
                      fill="none"
                      strokeWidth={13}
                    />
                    <path
                      id="sourcil-droit"
                      d={
                        pose === "stresse" || pose === "reflechit"
                          ? "M682 192 C704 170 724 164 746 168"
                          : "M682 178 C704 162 724 166 742 180"
                      }
                      fill="none"
                      strokeWidth={13}
                    />
                  </g>

                  {/* Bec articulé avec cire nasale de pigeon et langue visible à l'ouverture */}
                  <g id="bec">
                    <g transform={`rotate(${angleBec} 632 392)`}>
                      <path
                        id="bec-bas"
                        d="M636 398 C650 448 690 490 718 492 C742 468 746 432 740 406 C705 414 668 412 636 398 Z"
                        fill={`url(#bec-${idClip})`}
                      />
                      <path
                        id="bouche"
                        d="M654 406 C662 442 682 466 706 472 C726 454 732 434 728 412 C700 418 676 414 654 406 Z"
                        fill="#C92A3E"
                        stroke="none"
                      />
                      {bec > 0.28 ? (
                        <ellipse cx="696" cy="450" rx="22" ry="12" fill="#FF8DA1" stroke="none" />
                      ) : null}
                    </g>
                    <path
                      id="bec-haut"
                      d="M620 386 C650 344 724 332 768 374 C746 400 702 405 668 402 C648 400 632 394 620 386 Z"
                      fill={`url(#bec-${idClip})`}
                    />
                    {/* Reflet lumineux sur le bec */}
                    <path d="M664 362 C692 352 722 354 742 368" fill="none" stroke="#FFF4B8" strokeWidth={7} opacity={0.9} />
                    {/* Cire nasale blanche caractéristique du pigeon */}
                    <path
                      d="M622 372 C628 352 652 346 668 356 C664 374 646 382 624 380 Z"
                      fill="#FFF8EA"
                      strokeWidth={9}
                    />
                  </g>

                  {porte("tete")}
                </g>
              </g>

              {pose === "stresse" ? (
                <path
                  d={`M908 ${175 + ((frame % Math.round(fps)) / fps) * 58} q34 54 0 80 q-34 -26 0 -80 Z`}
                  fill="#7CC4FF"
                  strokeWidth={9}
                />
              ) : null}
              {pose === "surpris" ? (
                <g fill="#FFC61A" strokeWidth={8}>
                  <path d="M880 120 L900 40 L925 125 Z" />
                  <path d="M960 190 L1050 140 L985 225 Z" />
                  <path d="M340 120 L320 40 L295 125 Z" />
                </g>
              ) : null}
            </g>
          </g>
        </g>
      </g>
      {pose === "content" ? <Confettis frame={frame} /> : null}
    </svg>
  );
};

const COULEURS_CONFETTIS = ["#F4492B", "#FFC61A", "#22C55E", "#3B82F6", "#E8374B"];

const Confettis = ({ frame }: { frame: number }) => (
  <g>
    {Array.from({ length: 18 }, (_, i) => {
      const x = 80 + random(`cx${i}`) * 1100;
      const y = ((random(`cy${i}`) * 1254 + frame * (6 + random(`v${i}`) * 6)) % 1254) - 60;
      return (
        <rect
          key={i}
          x={x}
          y={y}
          width={26}
          height={14}
          rx={3}
          fill={COULEURS_CONFETTIS[i % 5]}
          transform={`rotate(${frame * 8 + i * 40} ${x + 13} ${y + 7})`}
        />
      );
    })}
  </g>
);
