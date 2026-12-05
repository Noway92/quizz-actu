import { useId } from "react";
import { random, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { ACCROCHES, type Accessoire, type Accroche } from "../../config/tenues";
import { DESSINS, POINTS } from "./Accessoires";

export type PosePigeon = "neutre" | "salut" | "parle" | "reflechit" | "stresse" | "montre" | "content" | "surpris" | "penche" | "renverse";

// Réglages de chaque pose, appliqués aux calques de assets/mascotte/pigeon.svg (mêmes coordonnées, viewBox 1254).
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
  inclinaison?: number;
  renverse?: boolean;
};

// Au-delà de ces angles, la base d'un membre sort de la silhouette, même avec l'épaule qui la masque.
const LIMITES = { aileDroite: [-110, 115], aileGauche: [-30, 20], brasAvant: [-15, 15], inclinaison: [-25, 25] } as const;
const borner = (valeur: number, [min, max]: readonly [number, number]) => Math.min(max, Math.max(min, valeur));

const REGLAGES: Record<PosePigeon, Reglage> = {
  neutre: { aileDroite: 72, aileGauche: 0, brasAvant: 0, tete: 0, pupilles: [0, 0], tailleYeux: 1, sourcils: 0, bec: 0 },
  parle: { aileDroite: 55, aileGauche: 0, brasAvant: -4, tete: -2, pupilles: [0, 4], tailleYeux: 1, sourcils: -6, bec: 0.5 },
  salut: { aileDroite: -25, aileGauche: -8, brasAvant: 0, tete: -4, pupilles: [6, -6], tailleYeux: 1, sourcils: -10, bec: 0.75, yeuxRieurs: true },
  reflechit: { aileDroite: -100, aileGauche: 0, brasAvant: 0, tete: -7, pupilles: [-14, -34], tailleYeux: 0.95, sourcils: -14, bec: 0 },
  stresse: { aileDroite: 80, aileGauche: 10, brasAvant: 6, tete: 3, pupilles: [-6, 0], tailleYeux: 1.12, sourcils: -18, bec: 0.3 },
  montre: { aileDroite: 0, aileGauche: 0, brasAvant: 0, tete: 0, pupilles: [16, -14], tailleYeux: 1, sourcils: 0, bec: 0.8 },
  content: { aileDroite: -45, aileGauche: -25, brasAvant: -10, tete: -5, pupilles: [0, 0], tailleYeux: 1, sourcils: -12, bec: 1, yeuxRieurs: true },
  surpris: { aileDroite: 40, aileGauche: -18, brasAvant: -6, tete: 4, pupilles: [0, 0], tailleYeux: 1.2, sourcils: -32, bec: 0.9 },
  penche: { aileDroite: 60, aileGauche: 0, brasAvant: 0, tete: 0, pupilles: [12, -10], tailleYeux: 1, sourcils: -8, bec: 0.1, inclinaison: 14 },
  renverse: { aileDroite: 20, aileGauche: -25, brasAvant: -10, tete: 0, pupilles: [0, 18], tailleYeux: 1.05, sourcils: -16, bec: 1, renverse: true },
};

const TRAIT = "#0E1A3D";
const CORPS = "M610 100 C790 100 880 235 885 420 C888 500 905 565 925 645 C950 765 930 900 840 970 C760 1030 520 1035 420 990 C330 950 312 830 330 700 C340 620 345 560 345 430 C345 235 440 100 610 100 Z";

const Oeil = ({ cx, cy, rx, ry, pupille, echelle, ferme, rieur }: {
  cx: number; cy: number; rx: number; ry: number; pupille: [number, number]; echelle: number; ferme: boolean; rieur: boolean;
}) => {
  if (rieur) {
    return <path d={`M${cx - rx * 0.8} ${cy + 14} Q${cx} ${cy - ry * 0.9} ${cx + rx * 0.8} ${cy + 14}`} fill="none" strokeWidth={16} />;
  }
  if (ferme) {
    return <path d={`M${cx - rx * 0.85} ${cy} Q${cx} ${cy + 22} ${cx + rx * 0.85} ${cy}`} fill="none" strokeWidth={14} />;
  }
  const rp = rx * 0.56;
  const [dx, dy] = pupille;
  return (
    <g transform={`translate(${cx} ${cy}) scale(${echelle}) translate(${-cx} ${-cy})`}>
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="#FFFFFF" />
      <g stroke="none" transform={`translate(${dx} ${dy})`}>
        <ellipse cx={cx + rx * 0.28} cy={cy + 8} rx={rp / Math.max(1, echelle * 0.95)} ry={(rp * 1.33) / Math.max(1, echelle * 0.95)} fill={TRAIT} />
        <circle cx={cx + 4} cy={cy - ry * 0.3} r={rx * 0.17} fill="#FFFFFF" />
      </g>
    </g>
  );
};

/**
 * Pigeon en calques animés. `ouverture` (0 à 1) pilote le bec ; s'il est absent, la pose donne la valeur
 * (et « parle » l'anime en attendant la synchro sur le volume de la voix).
 */
export const Pigeon = ({ pose, taille = 300, ouverture, accessoires = [], accessoiresStables = [], style }: {
  pose: PosePigeon; taille?: number; ouverture?: number; accessoires?: Accessoire[]; accessoiresStables?: Accessoire[]; style?: React.CSSProperties;
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame, fps, config: { damping: 9, stiffness: 160 } });
  // Une pièce déjà portée à la question précédente ne refait pas son « pop » : seul ce qui change apparaît.
  const porte = (accroche: Accroche) =>
    accessoires.filter((a) => ACCROCHES[a] === accroche).map((a) => {
      const [x, y] = POINTS[accroche];
      return <g key={a} transform={`translate(${x} ${y}) scale(${accessoiresStables.includes(a) ? 1 : pop})`}>{DESSINS[a]}</g>;
    });
  const idClip = useId().replace(/:/g, "");
  const r = REGLAGES[pose];

  const respiration = Math.sin(frame / 14) * 0.012;
  const clignement = !r.yeuxRieurs && pose !== "surpris" && frame % 96 > 91;
  const tremble = pose === "stresse" ? Math.sin(frame * 2.7) * 6 : 0;
  const saut = pose === "content" ? -Math.abs(Math.sin(frame / 6)) * 70 : 0;
  const coucou = pose === "salut" ? Math.sin(frame / 4) * 14 : 0;
  const battement = pose === "content" ? Math.sin(frame / 3) * 12 : 0;
  const hochement = pose === "parle" ? Math.sin(frame / 7) * 3 : pose === "reflechit" ? Math.sin(frame / 20) * 2 : 0;
  const bec = ouverture ?? (pose === "parle" ? 0.15 + Math.abs(Math.sin(frame / 2.6)) * 0.85 : r.bec);
  const angleBec = -24 + bec * 32;
  const aileDroite = borner(r.aileDroite + coucou + battement, LIMITES.aileDroite);
  const aileGauche = borner(r.aileGauche - battement, LIMITES.aileGauche);
  const brasAvant = borner(r.brasAvant, LIMITES.brasAvant);
  const inclinaison = borner((r.inclinaison ?? 0) + (r.inclinaison ? Math.sin(frame / 16) * 3 : 0), LIMITES.inclinaison);
  const balancier = r.renverse ? Math.sin(frame / 10) * 8 : 0;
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
          <circle cx="850" cy="615" r="115" />
        </clipPath>
      </defs>
      {r.renverse ? null : (
        <ellipse cx="600" cy={surSol ? 1232 : 1150} rx={(surSol ? 210 : 300) + saut * 0.8} ry="24" fill="rgba(0,0,0,0.22)" />
      )}
      <g transform={retournement}>
        <g stroke={TRAIT} strokeWidth={12} strokeLinejoin="round" strokeLinecap="round">
          {porte("sol")}
          <g transform={`translate(${tremble} ${saut}) ${posPigeon}`}>
          <g id="pattes">
            <path d="M450 980 L498 980 L494 1072 C520 1085 528 1118 500 1140 C470 1160 428 1158 402 1138 C380 1150 350 1150 330 1134 C305 1140 285 1125 295 1105 C320 1070 400 1062 446 1068 Z" fill="#FFC61A" />
            <path d="M478 984 L494 984 L492 1066 L476 1066 Z M300 1118 C330 1128 370 1132 402 1126 C440 1146 480 1144 508 1124 C506 1134 500 1140 500 1140 C470 1160 428 1158 402 1138 C380 1150 350 1150 330 1134 C312 1138 300 1130 300 1118 Z" fill="#E5A400" stroke="none" />
            <path d="M330 1134 C342 1114 362 1100 386 1092 M402 1138 C408 1116 424 1100 446 1092" fill="none" strokeWidth={9} />
            <path d="M658 990 L708 990 L708 1066 C760 1060 840 1070 870 1100 C885 1122 868 1140 845 1134 C825 1150 795 1150 775 1138 C750 1158 705 1158 680 1138 C655 1118 652 1090 662 1070 Z" fill="#FFC61A" />
            <path d="M690 994 L704 994 L704 1064 L690 1064 Z M666 1112 C700 1132 740 1132 775 1124 C805 1134 845 1130 876 1116 C876 1128 866 1138 845 1134 C825 1150 795 1150 775 1138 C750 1158 705 1158 680 1138 C670 1130 666 1122 666 1112 Z" fill="#E5A400" stroke="none" />
            <path d="M775 1138 C770 1116 756 1100 736 1092 M845 1134 C832 1114 812 1100 790 1092" fill="none" strokeWidth={9} />
          </g>

          <g transform={`rotate(${inclinaison} 600 1000) translate(0 1000) scale(1 ${1 + respiration}) translate(0 -1000)`}>
            {porte("dos")}
            <g id="aile-gauche" transform={`rotate(${aileGauche} 360 760)`}>
              <path d="M360 680 C300 650 200 650 110 672 C70 690 78 732 120 742 C76 762 82 804 122 812 C86 834 104 874 152 876 C222 880 300 870 360 860 Z" fill="#A9C4E4" />
              <path d="M120 742 C180 744 250 750 310 754 M122 812 C180 816 250 818 310 816" fill="none" strokeWidth={9} />
            </g>

            <g id="touffe" transform={`rotate(${r.tete + hochement} 640 480)`}>
              <path d="M480 190 C440 130 470 85 525 100 C515 60 560 40 595 75 C610 50 655 55 655 110 Z" fill="#A9C4E4" />
            </g>

            <g id="corps">
              <path d={CORPS} fill="#A9C4E4" />
              <g clipPath={`url(#corps-${idClip})`} stroke="none">
                <path d="M980 600 C980 860 860 1040 620 1040 L520 1040 C710 1000 830 920 870 760 C885 700 885 640 870 580 Z" fill="#8AA8D4" />
              </g>
              <path d={CORPS} fill="none" />
            </g>

            <g id="aile-droite" transform={`rotate(${aileDroite} 860 610)`}>
              <path d="M878 520 C960 468 1070 410 1160 386 C1196 378 1206 412 1180 432 C1150 456 1112 480 1092 496 C1140 496 1150 532 1110 556 C1082 574 1062 584 1042 594 C1082 606 1082 646 1040 666 C1000 690 950 704 905 712 C850 700 810 600 878 520 Z" fill="#A9C4E4" />
              <path d="M1040 666 C1000 690 950 704 905 712 L896 640 C960 640 1010 650 1040 666 Z" fill="#8AA8D4" stroke="none" />
              <path d="M1092 496 C1040 512 990 532 945 552 M1042 594 C1000 606 960 620 925 634" fill="none" strokeWidth={9} />
              {porte("mainDroite")}
            </g>

            {/* Épaule : le corps redessiné par-dessus la base de l'aile, pour qu'elle ne paraisse jamais décrochée. */}
            <g id="epaule" clipPath={`url(#epaule-${idClip})`}>
              <path d={CORPS} fill="#A9C4E4" stroke="none" />
              <g clipPath={`url(#corps-${idClip})`} stroke="none">
                <path d="M980 600 C980 860 860 1040 620 1040 L520 1040 C710 1000 830 920 870 760 C885 700 885 640 870 580 Z" fill="#8AA8D4" />
              </g>
              <path d={CORPS} fill="none" />
            </g>

            <g id="bras-avant" transform={`rotate(${brasAvant} 520 640)`}>
              <g id="journal" transform="rotate(-30 270 600)">
                <rect x="205" y="470" width="130" height="280" rx="12" fill="#FFFFFF" />
                <ellipse cx="270" cy="470" rx="66" ry="24" fill="#FFFFFF" />
                <path d="M270 470 m-34 0 a34 12 0 1 1 58 6 a18 7 0 1 1 -26 -4" fill="none" strokeWidth={8} />
                <path d="M232 535 L306 535 M232 575 L296 575 M232 615 L306 615 M232 655 L290 655" fill="none" stroke="#22408A" strokeWidth={9} />
              </g>
            </g>

            <g id="sacoche">
              <path d="M200 720 C188 760 186 850 198 900 L222 908 L228 712 Z" fill="#1F3A8A" />
              <path d="M222 700 C300 682 560 690 632 716 C672 740 672 820 665 880 C655 960 600 1000 520 1005 C430 1010 320 1005 262 985 C206 960 196 880 202 800 C204 750 208 715 222 700 Z" fill="#F4492B" />
              <path d="M240 960 C300 990 400 998 500 996 C570 994 620 975 645 945 C540 975 360 975 240 960 Z" fill="#C8321C" stroke="none" />
              <path d="M236 740 C230 790 230 840 238 890" fill="none" stroke="#FF8A6E" strokeWidth={16} />
              <path d="M244 722 C330 708 560 714 618 736 C646 756 648 820 644 876 C636 940 596 974 520 982 C440 988 340 984 278 968" fill="none" stroke="#FFB4A2" strokeWidth={5} strokeDasharray="16 12" />
              <path d="M215 930 C320 962 470 970 650 930" fill="none" strokeWidth={9} />
              <g transform="translate(22 0) rotate(-8 505 845)">
                <rect x="375" y="795" width="260" height="98" rx="6" fill="#FFFFFF" />
                <text x="505" y="863" textAnchor="middle" fontFamily="'Arial Black','Roboto',Impact,sans-serif" fontWeight={900} fontSize={66} fill={TRAIT} stroke="none" textLength={220} lengthAdjust="spacingAndGlyphs">PRESSE</text>
              </g>
            </g>

            <g id="bretelle">
              <path d="M862 488 L896 546 L642 760 L600 716 Z" fill="#F4492B" />
              <path d="M868 510 L612 726 M886 540 L634 752" fill="none" stroke="#FFB4A2" strokeWidth={5} strokeDasharray="16 12" />
            </g>
            {porte("torse")}
            {porte("cou")}

            <g id="bras-avant-aile" transform={`rotate(${brasAvant} 520 640)`}>
              <path d="M262 790 C250 710 330 615 440 585 C520 565 580 615 562 680 C552 720 520 750 480 770 C478 800 462 818 440 816 C434 838 414 850 396 842 C388 862 366 870 348 860 C338 876 312 878 296 864 C272 850 262 820 262 790 Z" fill="#A9C4E4" />
              <path d="M296 864 C272 850 262 820 262 790 C262 760 270 735 285 712 C290 770 320 820 348 860 C338 876 312 878 296 864 Z" fill="#8AA8D4" stroke="none" />
              <path d="M440 816 C438 800 444 785 456 776 M396 842 C396 822 402 806 414 796 M348 860 C350 840 356 826 366 816" fill="none" strokeWidth={9} />
              {porte("mainGauche")}
            </g>

            <g id="tete" transform={`rotate(${r.tete + hochement} 640 480)`}>
              <Oeil cx={540} cy={330} rx={80} ry={94} pupille={r.pupilles} echelle={r.tailleYeux} ferme={clignement} rieur={!!r.yeuxRieurs} />
              <Oeil cx={738} cy={292} rx={68} ry={80} pupille={r.pupilles} echelle={r.tailleYeux} ferme={clignement} rieur={!!r.yeuxRieurs} />
              <g transform={`translate(0 ${r.sourcils})`}>
                <path id="sourcil-gauche" d={pose === "stresse" || pose === "reflechit" ? "M478 205 C500 190 540 196 572 214" : "M478 225 C495 195 535 182 572 190"} fill="none" strokeWidth={12} />
                <path id="sourcil-droit" d={pose === "stresse" || pose === "reflechit" ? "M684 192 C704 172 722 166 742 168" : "M684 180 C704 166 722 170 738 182"} fill="none" strokeWidth={12} />
              </g>
              <g id="bec">
                <g transform={`rotate(${angleBec} 632 392)`}>
                  <path id="bec-bas" d="M636 398 C650 448 690 490 718 492 C742 468 746 432 740 406 C705 414 668 412 636 398 Z" fill="#FFC61A" />
                  <path id="bouche" d="M654 406 C662 442 682 466 706 472 C726 454 732 434 728 412 C700 418 676 414 654 406 Z" fill="#E8374B" stroke="none" />
                </g>
                <path id="bec-haut" d="M622 386 C650 348 722 334 764 376 C742 400 700 404 668 402 C648 400 632 394 622 386 Z" fill="#FFC61A" />
              </g>
              {porte("tete")}
            </g>
          </g>

          {pose === "stresse" ? (
            <path d={`M880 ${170 + (frame % 30) * 2} q30 50 0 74 q-30 -24 0 -74 Z`} fill="#7CC4FF" strokeWidth={8} />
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
      return <rect key={i} x={x} y={y} width={26} height={14} rx={3} fill={COULEURS_CONFETTIS[i % 5]} transform={`rotate(${frame * 8 + i * 40} ${x + 13} ${y + 7})`} />;
    })}
  </g>
);
