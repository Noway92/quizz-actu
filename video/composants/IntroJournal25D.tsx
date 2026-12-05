import { useEffect, useState } from "react";
import {
  AbsoluteFill,
  Audio,
  Easing,
  Img,
  Sequence,
  continueRender,
  delayRender,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { ENCRE, FOND_PAPIER } from "../styles-carte";
import { chargerPolices, NOMS_CATEGORIES, POLICE } from "../theme";
import type { Audio as AudioDonnee, QuestionVideo } from "../types";

export type ApercuQuestion = Pick<QuestionVideo, "question" | "categorie" | "image">;

export interface PropsIntroJournal25D {
  date?: string;
  accroche?: string;
  audio?: AudioDonnee;
  editionSpeciale?: boolean;
  questions?: ApercuQuestion[];
  couleurs?: Record<string, string>;
}

const DATE_DEFAUT = "2026-11-29";
const ACCROCHE_SECOURS = "L'actu du jour en 10 défis chrono !";
const DEBUT_VOIX = 4;

// Thème centralisé de l'intro 2.5D (couleurs, ressorts, courbes)
const THEME = {
  couleurs: {
    bureauHaut: "#36281c",
    bureauBas: "#1b130d",
    papierJournal: "#f5ecda",
    papierCarte: "#fffdf7",
    encre: ENCRE,
    encreDouce: "#4a4035",
    jauneUne: "#ffc61a",
    surligneur: "#ffe44d",
    rougeTampon: "#d62828",
    rougeFlash: "#dc2626",
    scotch: "rgba(247, 215, 116, 0.80)",
    ombreChaude: "rgba(38, 22, 10, 0.42)",
    fondTransition: FOND_PAPIER,
  },
  spring: {
    impact: { damping: 14, stiffness: 210, mass: 0.85 },
    tampon: { damping: 11, stiffness: 260, mass: 0.75 },
    polaro: { damping: 13, stiffness: 170, mass: 0.9 },
  },
  ease: {
    sortie: Easing.out(Easing.cubic),
    plongee: Easing.inOut(Easing.exp),
    doux: Easing.inOut(Easing.sin),
  },
} as const;

const COULEURS_DEFAUT: Record<string, string> = {
  france: "#2563eb",
  monde: "#f97316",
  sport: "#16a34a",
  tech: "#7c3aed",
  culture: "#ec4899",
  insolite: "#eab308",
  economie: "#0891b2",
};

const MOIS_LONGS = [
  "JANVIER", "FÉVRIER", "MARS", "AVRIL", "MAI", "JUIN",
  "JUILLET", "AOÛT", "SEPTEMBRE", "OCTOBRE", "NOVEMBRE", "DÉCEMBRE",
];

const MOIS_COURTS = [
  "JAN.", "FÉV.", "MAR.", "AVR.", "MAI", "JUIN",
  "JUIL.", "AOÛT", "SEPT.", "OCT.", "NOV.", "DÉC.",
];

const formaterDateLongue = (iso: string) => {
  const [a, m, j] = iso.split("-").map(Number);
  return `${j === 1 ? "1ER" : j || 1} ${MOIS_LONGS[(m || 1) - 1]} ${a || 2026}`;
};

const formaterDateTampon = (iso: string) => {
  const [, m, j] = iso.split("-").map(Number);
  return `${j === 1 ? "1ER" : j || 1} ${MOIS_COURTS[(m || 1) - 1]}`;
};

const tronquerMots = (texte: string, max: number) => {
  if (texte.length <= max) return texte;
  const coupe = texte.slice(0, max - 1);
  const dernierEspace = coupe.lastIndexOf(" ");
  return `${(dernierEspace > max * 0.55 ? coupe.slice(0, dernierEspace) : coupe).trimEnd()}…`;
};

// Sélectionne jusqu'à 3 questions illustrées de catégories variées pour les polaroïds du jour
const choisirPolaroids = (questions: ApercuQuestion[]): ApercuQuestion[] => {
  const avecImage = questions.filter((q) => Boolean(q.image));
  const selection: ApercuQuestion[] = [];
  const vues = new Set<string>();
  for (const q of avecImage) {
    if (!vues.has(q.categorie)) {
      selection.push(q);
      vues.add(q.categorie);
      if (selection.length === 3) return selection;
    }
  }
  for (const q of avecImage) {
    if (!selection.includes(q)) {
      selection.push(q);
      if (selection.length === 3) return selection;
    }
  }
  return selection;
};

const choisirCategories = (questions: ApercuQuestion[]): string[] => {
  const uniques: string[] = [];
  for (const q of questions) {
    if (!uniques.includes(q.categorie)) uniques.push(q.categorie);
    if (uniques.length === 4) break;
  }
  return uniques.length >= 2 ? uniques : ["france", "monde", "tech", "insolite"];
};

/* ============================================================================
 * Couche 1 : Bureau de rédaction (bois mat chaud + accessoires hors-champ)
 * ========================================================================== */
const BureauRedaction = () => (
  <div
    style={{
      position: "absolute",
      left: -740,
      top: -1095,
      width: 2400,
      height: 3600,
      background: `radial-gradient(ellipse at 38% 30%, #5a432e 0%, ${THEME.couleurs.bureauHaut} 40%, ${THEME.couleurs.bureauBas} 100%)`,
    }}
  >
    {/* Veines de bois du plateau */}
    <div
      style={{
        position: "absolute",
        inset: 0,
        backgroundImage:
          "repeating-linear-gradient(94deg, rgba(255,235,205,0.04) 0px, rgba(255,235,205,0.04) 4px, transparent 4px, transparent 46px), repeating-linear-gradient(94deg, rgba(0,0,0,0.12) 0px, rgba(0,0,0,0.12) 2px, transparent 2px, transparent 190px)",
      }}
    />
    <svg viewBox="0 0 2400 3600" width={2400} height={3600} style={{ position: "absolute", inset: 0 }}>
      <defs>
        <filter id="ombre-objet" x="-30%" y="-30%" width="170%" height="170%">
          <feDropShadow dx="12" dy="18" stdDeviation="14" floodColor="#140a03" floodOpacity="0.55" />
        </filter>
      </defs>

      {/* Feuilles kraft éparpillées autour du journal */}
      <g filter="url(#ombre-objet)">
        <g transform="translate(1200 1800) rotate(5.2)">
          <rect x={-500} y={-760} width={1000} height={1520} rx={10} fill="#d9c6a3" />
        </g>
        <g transform="translate(470 1030) rotate(-14)">
          <rect x={-250} y={-330} width={500} height={660} rx={8} fill="#efe6cf" />
          <g stroke="#9b8c6c" strokeWidth={5} opacity={0.7}>
            {Array.from({ length: 11 }, (_, i) => <line key={i} x1={-205} x2={205} y1={-250 + i * 46} y2={-250 + i * 46} />)}
          </g>
        </g>
        <g transform="translate(1950 2780) rotate(11)">
          <rect x={-260} y={-300} width={520} height={600} rx={8} fill="#f2ead7" />
          <g stroke="#a09270" strokeWidth={5} opacity={0.65}>
            {Array.from({ length: 10 }, (_, i) => <line key={i} x1={-215} x2={215} y1={-230 + i * 46} y2={-230 + i * 46} />)}
          </g>
        </g>
      </g>

      {/* Tasse de café vue de dessus (haut-droite) */}
      <g transform="translate(1930 780)" filter="url(#ombre-objet)">
        <circle r={250} fill="#efe9de" stroke="#1a120b" strokeWidth={8} />
        <circle r={190} fill="#f8f4ea" stroke="#1a120b" strokeWidth={6} />
        <circle r={150} fill="#3a1f0e" />
        <circle r={150} fill="none" stroke="#6b3a1b" strokeWidth={12} />
        <path d="M-70 -60 C-20 -110 60 -100 90 -50" fill="none" stroke="#a8693a" strokeWidth={10} strokeLinecap="round" opacity={0.7} />
        <path d="M185 -30 C300 -50 310 70 185 60" fill="none" stroke="#f8f4ea" strokeWidth={42} />
        <path d="M185 -30 C300 -50 310 70 185 60" fill="none" stroke="#1a120b" strokeWidth={8} />
      </g>

      {/* Crayon jaune (haut-gauche) */}
      <g transform="translate(300 330) rotate(-24)" filter="url(#ombre-objet)">
        <rect x={-280} y={-26} width={640} height={52} rx={6} fill="#f4b400" stroke="#1a120b" strokeWidth={7} />
        <rect x={-280} y={-9} width={640} height={16} fill="#ffd54f" opacity={0.65} />
        <polygon points="360,-26 470,0 360,26" fill="#f2d3a8" stroke="#1a120b" strokeWidth={7} />
        <polygon points="430,-9 470,0 430,9" fill="#1f1b18" />
        <rect x={-330} y={-26} width={56} height={52} rx={5} fill="#c0c7d1" stroke="#1a120b" strokeWidth={7} />
      </g>

      {/* Lunettes rondes (bas-gauche) */}
      <g transform="translate(560 2960) rotate(-8)" fill="none" stroke="#14100c" strokeWidth={14} filter="url(#ombre-objet)">
        <circle cx={-130} cy={0} r={105} fill="rgba(190,215,235,0.28)" />
        <circle cx={130} cy={0} r={105} fill="rgba(190,215,235,0.28)" />
        <path d="M-25 -12 C-8 -30 8 -30 25 -12" />
        <path d="M-235 -10 L-380 -48 M235 -10 L380 -48" />
      </g>

      {/* Règle en bois (bas) */}
      <g transform="translate(1250 3180) rotate(-3)" filter="url(#ombre-objet)">
        <rect x={-520} y={-42} width={1040} height={84} rx={6} fill="#d9b374" stroke="#1a120b" strokeWidth={6} />
        {Array.from({ length: 27 }, (_, i) => (
          <line key={i} x1={-500 + i * 38} x2={-500 + i * 38} y1={-42} y2={i % 5 === 0 ? 6 : -14} stroke="#1a120b" strokeWidth={4} />
        ))}
      </g>

      {/* Tampon encreur et son encrier rouge (bas-droite) */}
      <g transform="translate(2060 3350)" filter="url(#ombre-objet)">
        <rect x={-190} y={-120} width={380} height={240} rx={26} fill="#2b2f3a" stroke="#1a120b" strokeWidth={7} />
        <rect x={-150} y={-84} width={300} height={168} rx={14} fill="#b3261e" />
        <rect x={-150} y={-84} width={300} height={60} rx={14} fill="#d33a30" opacity={0.7} />
      </g>

      {/* Post-it jaune et trombones */}
      <g transform="translate(220 1900) rotate(7)" filter="url(#ombre-objet)">
        <rect x={-150} y={-150} width={300} height={300} fill="#ffe66d" stroke="#bfa21f" strokeWidth={4} />
        <path d="M-95 -70 L95 -76 M-95 -14 L70 -18 M-95 42 L90 38" stroke="#8f7a1a" strokeWidth={9} strokeLinecap="round" fill="none" />
      </g>
      <g transform="translate(300 2400) rotate(32)" fill="none" stroke="#d6dce6" strokeWidth={13} strokeLinecap="round" filter="url(#ombre-objet)">
        <path d="M0 0 L0 130 C0 166 56 166 56 130 L56 24 C56 -8 12 -8 12 24 L12 112 C12 136 40 136 40 112 L40 44" />
      </g>
      <g transform="translate(2150 1750) rotate(-20)" fill="none" stroke="#c9d0dc" strokeWidth={13} strokeLinecap="round" filter="url(#ombre-objet)">
        <path d="M0 0 L0 130 C0 166 56 166 56 130 L56 24 C56 -8 12 -8 12 24 L12 112 C12 136 40 136 40 112 L40 44" />
      </g>
    </svg>
  </div>
);
/* ============================================================================
 * Polaroïd scotché avec photo réelle d'une question du jour + Ken Burns
 * ========================================================================== */
const PolaroidActu = ({
  question,
  couleur,
  x,
  y,
  angle,
  delai,
  largeur = 224,
  zIndex = 6,
}: {
  question: ApercuQuestion;
  couleur: string;
  x: number;
  y: number;
  angle: number;
  delai: number;
  largeur?: number;
  zIndex?: number;
}) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const f = Math.max(0, frame - delai);
  const entree = spring({ frame: f, fps, config: THEME.spring.polaro });
  const ty = interpolate(entree, [0, 1], [110, 0]);
  const echelle = interpolate(entree, [0, 1], [0.78, 1]);
  const rotEntree = interpolate(entree, [0, 1], [angle * 2.1, angle]);

  // Ken Burns discret sur la photo
  const zoomPhoto = interpolate(frame, [0, durationInFrames], [1.02, 1.12], {
    easing: THEME.ease.doux,
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const nomCat = NOMS_CATEGORIES[question.categorie] ?? question.categorie.toUpperCase();
  const hauteurPhoto = Math.round(largeur * 0.78);

  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        width: largeur,
        opacity: entree,
        transform: `translateY(${ty}px) rotate(${rotEntree}deg) scale(${echelle})`,
        transformOrigin: "50% 10%",
        background: "#fffdf8",
        padding: "10px 10px 14px",
        borderRadius: 5,
        border: `3.5px solid ${THEME.couleurs.encre}`,
        boxShadow: `10px 14px 22px ${THEME.couleurs.ombreChaude}`,
        zIndex,
      }}
    >
      {/* Morceau de scotch translucide en haut */}
      <div
        style={{
          position: "absolute",
          top: -14,
          left: "50%",
          width: 76,
          height: 22,
          transform: `translateX(-50%) rotate(${-angle * 0.45}deg)`,
          background: THEME.couleurs.scotch,
          borderLeft: "2px dashed rgba(120,90,40,0.24)",
          borderRight: "2px dashed rgba(120,90,40,0.24)",
          boxShadow: "0 2px 4px rgba(0,0,0,0.14)",
        }}
      />

      {/* Cadre photo */}
      <div
        style={{
          width: "100%",
          height: hauteurPhoto,
          overflow: "hidden",
          background: "#e7dec9",
          border: `2px solid ${THEME.couleurs.encre}`,
          position: "relative",
        }}
      >
        {question.image ? (
          <Img
            src={staticFile(question.image)}
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
              transform: `scale(${zoomPhoto})`,
              filter: "contrast(1.06) saturate(1.05)",
            }}
          />
        ) : (
          <div
            style={{
              width: "100%",
              height: "100%",
              background: `linear-gradient(135deg, ${couleur} 0%, #1e293b 100%)`,
            }}
          />
        )}
      </div>

      {/* Légende de catégorie style coupure de presse */}
      <div
        style={{
          marginTop: 9,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 6,
        }}
      >
        <span
          style={{
            display: "inline-block",
            background: couleur,
            color: "#ffffff",
            fontFamily: POLICE,
            fontWeight: 900,
            fontSize: 15,
            letterSpacing: 1,
            padding: "3px 9px",
            borderRadius: 4,
            border: `2px solid ${THEME.couleurs.encre}`,
          }}
        >
          {nomCat}
        </span>
        <span
          style={{
            fontFamily: "Georgia, 'Times New Roman', serif",
            fontStyle: "italic",
            fontSize: 14,
            fontWeight: 700,
            color: THEME.couleurs.encreDouce,
          }}
        >
          EN UNE
        </span>
      </div>
    </div>
  );
};

/* ============================================================================
 * Tampon encreur qui claque (date du jour ou FLASH INFO)
 * ========================================================================== */
const TamponDate = ({
  texte,
  sousTexte,
  delai,
  editionSpeciale = false,
}: {
  texte: string;
  sousTexte: string;
  delai: number;
  editionSpeciale?: boolean;
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const f = Math.max(0, frame - delai);
  const p = spring({ frame: f, fps, config: THEME.spring.tampon });
  const echelle = interpolate(p, [0, 1], [1.95, 1]);
  const opacite = interpolate(f, [0, 3], [0, 0.94], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const couleur = editionSpeciale ? THEME.couleurs.rougeFlash : THEME.couleurs.rougeTampon;

  return (
    <div
      style={{
        position: "absolute",
        top: 66,
        right: 26,
        transform: `rotate(9deg) scale(${echelle})`,
        opacity: opacite,
        border: `5px solid ${couleur}`,
        borderRadius: 10,
        padding: "4px 6px",
        background: "rgba(255, 250, 240, 0.86)",
        boxShadow: "0 4px 10px rgba(140, 20, 20, 0.18)",
        zIndex: 8,
      }}
    >
      <div
        style={{
          border: `2px dashed ${couleur}`,
          borderRadius: 6,
          padding: "5px 14px",
          textAlign: "center",
          fontFamily: POLICE,
          color: couleur,
        }}
      >
        <div style={{ fontSize: 15, fontWeight: 900, letterSpacing: 2, lineHeight: 1 }}>{sousTexte}</div>
        <div style={{ fontSize: 27, fontWeight: 900, letterSpacing: 1, lineHeight: 1.15, marginTop: 2 }}>{texte}</div>
      </div>
    </div>
  );
};

/* ============================================================================
 * Couches 4 & 5 : Étalonnage chaud + Grain papier (stop-motion 2 images) + Vignettage
 * ========================================================================== */
const FinitionPapier = () => {
  const frame = useCurrentFrame();
  // Stop-motion sur 2 images (15 Hz) pour un grain papier vivant sans scintillement
  const pas = Math.floor(frame / 2);
  const grainSvg = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='220' height='220' filter='url(%23n)' opacity='0.55'/%3E%3C/svg%3E")`;

  return (
    <>
      <AbsoluteFill
        style={{
          pointerEvents: "none",
          background:
            "linear-gradient(132deg, rgba(255,232,175,0.18) 0%, transparent 42%, rgba(20,12,6,0.16) 100%)",
          mixBlendMode: "soft-light",
        }}
      />
      <AbsoluteFill
        style={{
          pointerEvents: "none",
          backgroundImage: grainSvg,
          backgroundSize: "220px 220px",
          backgroundPosition: `${(pas * 37) % 220}px ${(pas * 61) % 220}px`,
          opacity: 0.06,
          mixBlendMode: "multiply",
        }}
      />
      <AbsoluteFill
        style={{
          pointerEvents: "none",
          background: "radial-gradient(ellipse at 50% 46%, transparent 56%, rgba(18,11,6,0.34) 100%)",
        }}
      />
    </>
  );
};

/* ============================================================================
 * Composition principale : Intro 2.5D « La Une du Matin »
 * ========================================================================== */
export const IntroJournal25D = ({
  date = DATE_DEFAUT,
  accroche,
  audio,
  editionSpeciale = false,
  questions = [],
  couleurs = COULEURS_DEFAUT,
}: PropsIntroJournal25D) => {
  const [policesHandle] = useState(() => delayRender("polices-intro-25d"));
  useEffect(() => {
    chargerPolices()
      .catch(() => undefined)
      .finally(() => continueRender(policesHandle));
  }, [policesHandle]);

  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const t = frame / fps;

  const texteAccroche = accroche?.trim() || ACCROCHE_SECOURS;
  const polaroids = choisirPolaroids(questions);
  const categories = choisirCategories(questions);
  const breves = questions.slice(0, 2).map((q) => tronquerMots(q.question, 62));
  const nombreQuestions = questions.length >= 5 ? questions.length : 10;

  // 1. Travelling d'approche : on part de loin (le bureau entier, le journal posé au centre) et on s'avance jusqu'à la Une
  const ZOOM_DEPART = 0.5;
  const debutPlongee = Math.max(Math.round(fps * 1.3), durationInFrames - Math.max(16, Math.round(fps * 0.72)));
  const finApproche = Math.max(Math.round(fps * 0.8), Math.min(Math.round(durationInFrames * 0.56), debutPlongee - 6));
  const approche = interpolate(frame, [0, finApproche], [0, 1], {
    easing: Easing.out(Easing.cubic),
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const zoomApproche = interpolate(approche, [0, 1], [ZOOM_DEPART, 1]);
  const dropY = interpolate(approche, [0, 1], [-150, 0]);
  const ombreFlou = interpolate(approche, [0, 1], [34, 28]);
  const ombreY = interpolate(approche, [0, 1], [26, 22]);

  // 2. Plongée caméra finale centrée sur la carte « AU PROGRAMME » (dernières ~0,72 s)
  const plongee = interpolate(frame, [debutPlongee, durationInFrames - 2], [0, 1], {
    easing: THEME.ease.plongee,
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // Raccord final vers la teinte papier crème FOND_PAPIER de Question 1
  const raccordQ1 = interpolate(frame, [durationInFrames - Math.round(fps * 0.22), durationInFrames - 1], [0, 1], {
    easing: THEME.ease.sortie,
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // 3. Dérive cinématique douce de la caméra (jamais figée) ; l'angle d'approche est plus rasant au départ
  const deriveX = Math.sin(t * 1.35) * 13 * (1 - plongee);
  const deriveY = Math.cos(t * 1.05) * 9 * (1 - plongee);
  const rotX = interpolate(plongee, [0, 1], [interpolate(approche, [0, 1], [17, 7.2]) + Math.sin(t * 1.1) * 1.3, 0]);
  const rotY = interpolate(plongee, [0, 1], [interpolate(approche, [0, 1], [-9, -3.0]) + Math.cos(t * 1.25) * 1.4, 0]);
  const rotZ = interpolate(plongee, [0, 1], [interpolate(approche, [0, 1], [-8, -1.2]) + Math.sin(t * 0.9) * 0.45, 0]);

  // Zoom centré exactement sur la carte « AU PROGRAMME » (x ≈ 249 sur 920 → décalage -211 px ; y ≈ 715 sur 1410 → +10 px)
  const zoomPlongee = interpolate(plongee, [0, 1], [1, 2.55]);
  const echelleCam = zoomApproche * zoomPlongee;
  const transCamX = deriveX + 211 * (zoomPlongee - 1);
  const transCamY = dropY + deriveY + 60 * plongee;

  // 4. Trait de surligneur jaune animé derrière l'accroche, quand la caméra est arrivée
  const surlignage = interpolate(frame, [Math.round(finApproche * 0.55), finApproche + Math.round(fps * 0.2)], [0, 1], {
    easing: THEME.ease.sortie,
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // 3 polaroïds disposés en éventail propre dans la bande basse du journal : ils se scotchent pendant l'approche
  const baseDelai = Math.round(finApproche * 0.3);
  const emplacementsPolaro = [
    { x: 14, y: 1124, angle: -7.5, delai: baseDelai, largeur: 222, zIndex: 6 },
    { x: 222, y: 1160, angle: 3.5, delai: baseDelai + Math.round(fps * 0.14), largeur: 222, zIndex: 7 },
    { x: 432, y: 1130, angle: -4.5, delai: baseDelai + Math.round(fps * 0.28), largeur: 214, zIndex: 6 },
  ];

  return (
    <AbsoluteFill style={{ background: THEME.couleurs.bureauBas, overflow: "hidden" }}>
      {/* Couche 2 : le monde (bureau + journal + polaroïds) filmé par une seule caméra en perspective */}
      <AbsoluteFill
        style={{
          perspective: "1600px",
          perspectiveOrigin: "50% 48%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div
          style={{
            position: "relative",
            width: 920,
            height: 1410,
            marginTop: -120,
            transform: `translate3d(${transCamX}px, ${transCamY}px, 0) scale(${echelleCam}) rotateX(${rotX}deg) rotateY(${rotY}deg) rotateZ(${rotZ}deg)`,
            transformStyle: "preserve-3d",
          }}
        >
          <BureauRedaction />

          {/* Page de Une « LE QUOTIDIEN · QUIZ ACTU » */}
          <div
            style={{
              position: "absolute",
              inset: 0,
              background: `linear-gradient(165deg, #fbf4e4 0%, ${THEME.couleurs.papierJournal} 58%, #eadec5 100%)`,
              border: `6px solid ${THEME.couleurs.encre}`,
              borderRadius: 12,
              boxShadow: `0 ${ombreY}px ${ombreFlou}px rgba(12, 6, 2, 0.58), 12px 14px 0 rgba(20, 14, 8, 0.28)`,
              padding: "26px 34px 30px",
              overflow: "hidden",
              fontFamily: POLICE,
            }}
          >
            {/* Pli vertical réaliste du papier journal */}
            <div
              style={{
                position: "absolute",
                top: 0,
                bottom: 0,
                left: "48%",
                width: 44,
                background:
                  "linear-gradient(90deg, transparent, rgba(50,36,20,0.08) 44%, rgba(255,253,245,0.22) 52%, rgba(50,36,20,0.05) 62%, transparent)",
                pointerEvents: "none",
              }}
            />

            {/* Double filet éditorial intérieur */}
            <div
              style={{
                position: "absolute",
                inset: 12,
                border: "2px solid rgba(20,20,20,0.65)",
                borderRadius: 6,
                pointerEvents: "none",
              }}
            />

            {/* Sur-titre éditorial */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                borderBottom: `3px solid ${THEME.couleurs.encre}`,
                paddingBottom: 10,
                marginBottom: 14,
                fontFamily: "Georgia, 'Times New Roman', serif",
                fontWeight: 700,
                fontSize: 19,
                letterSpacing: 1.2,
                color: THEME.couleurs.encre,
              }}
            >
              <span>LE QUOTIDIEN</span>
              <span>ÉDITION DU {formaterDateLongue(date)}</span>
              <span>PARIS</span>
            </div>

            {/* Bandeau Édition Spéciale si activé */}
            {editionSpeciale ? (
              <div
                style={{
                  background: THEME.couleurs.rougeFlash,
                  color: "#ffffff",
                  border: `4px solid ${THEME.couleurs.encre}`,
                  boxShadow: `6px 6px 0 ${THEME.couleurs.encre}`,
                  borderRadius: 8,
                  padding: "7px 14px",
                  marginBottom: 14,
                  textAlign: "center",
                  fontWeight: 900,
                  fontSize: 25,
                  letterSpacing: 2.4,
                }}
              >
                ● FLASH INFO · ÉDITION SPÉCIALE ●
              </div>
            ) : null}

            {/* Manchette principale QUIZ ACTU */}
            <div style={{ textAlign: "center", marginBottom: 16 }}>
              <div
                style={{
                  display: "inline-block",
                  background: editionSpeciale ? THEME.couleurs.rougeFlash : THEME.couleurs.jauneUne,
                  color: editionSpeciale ? "#ffffff" : THEME.couleurs.encre,
                  border: `6px solid ${THEME.couleurs.encre}`,
                  boxShadow: `10px 10px 0 ${THEME.couleurs.encre}`,
                  borderRadius: 10,
                  padding: "8px 42px",
                  fontWeight: 900,
                  fontSize: 96,
                  lineHeight: 1.02,
                  letterSpacing: 3,
                }}
              >
                QUIZ ACTU
              </div>
            </div>

            {/* Double filet sous la manchette */}
            <div
              style={{
                borderTop: `5px solid ${THEME.couleurs.encre}`,
                borderBottom: `2px solid ${THEME.couleurs.encre}`,
                height: 10,
                marginBottom: 20,
              }}
            />

            {/* Gros titre / Accroche du jour avec surligneur jaune animé */}
            <div
              style={{
                position: "relative",
                background: "#fffaf0",
                border: `4px solid ${THEME.couleurs.encre}`,
                borderRadius: 12,
                padding: "20px 28px",
                marginBottom: 22,
                boxShadow: "6px 6px 0 rgba(20,20,20,0.14)",
              }}
            >
              <div
                style={{
                  position: "absolute",
                  left: 24,
                  right: 24,
                  top: 22,
                  bottom: 22,
                  background: `linear-gradient(180deg, transparent 8%, ${THEME.couleurs.surligneur} 18%, ${THEME.couleurs.surligneur} 82%, transparent 92%)`,
                  opacity: 0.56,
                  transformOrigin: "0% 50%",
                  transform: `scaleX(${surlignage}) rotate(-0.5deg)`,
                  borderRadius: 8,
                  pointerEvents: "none",
                }}
              />
              <div
                style={{
                  position: "relative",
                  textAlign: "center",
                  fontWeight: 900,
                  fontSize: 47,
                  lineHeight: 1.15,
                  color: THEME.couleurs.encre,
                }}
              >
                {texteAccroche}
              </div>
            </div>

            {/* Corps de la Une en 2 colonnes : à gauche la carte cible 9:16, à droite les brèves du matin */}
            <div style={{ display: "flex", gap: 26, alignItems: "flex-start" }}>
              {/* CARTE DU QUIZ DU JOUR (cible de la plongée caméra vers Q1) */}
              <div
                style={{
                  flex: "0 0 434px",
                  background: THEME.couleurs.papierCarte,
                  border: `6px solid ${THEME.couleurs.encre}`,
                  borderRadius: 20,
                  boxShadow: `12px 12px 0 ${THEME.couleurs.encre}`,
                  padding: "22px 22px 22px",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  minHeight: 495,
                }}
              >
                <div>
                  <div
                    style={{
                      display: "inline-block",
                      background: THEME.couleurs.encre,
                      color: THEME.couleurs.jauneUne,
                      fontWeight: 900,
                      fontSize: 19,
                      letterSpacing: 1.8,
                      padding: "6px 14px",
                      borderRadius: 8,
                      marginBottom: 14,
                    }}
                  >
                    AU PROGRAMME
                  </div>

                  <div
                    style={{
                      fontWeight: 900,
                      fontSize: 42,
                      lineHeight: 1.08,
                      color: THEME.couleurs.encre,
                      marginBottom: 6,
                    }}
                  >
                    {nombreQuestions} QUESTIONS
                  </div>
                  <div
                    style={{
                      fontWeight: 900,
                      fontSize: 23,
                      color: THEME.couleurs.rougeTampon,
                      letterSpacing: 0.8,
                      marginBottom: 18,
                    }}
                  >
                    3 SECONDES CHRONO
                  </div>

                  {/* Pastilles dynamiques des catégories du jour */}
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginBottom: 18 }}>
                    {categories.map((cat, idx) => {
                      const popCat = spring({
                        frame: Math.max(0, frame - Math.round(fps * (0.22 + idx * 0.07))),
                        fps,
                        config: THEME.spring.polaro,
                      });
                      const col = couleurs[cat] ?? COULEURS_DEFAUT[cat] ?? "#2563eb";
                      return (
                        <span
                          key={cat}
                          style={{
                            display: "inline-block",
                            background: col,
                            color: "#ffffff",
                            fontWeight: 900,
                            fontSize: 19,
                            padding: "6px 13px",
                            borderRadius: 8,
                            border: `3px solid ${THEME.couleurs.encre}`,
                            boxShadow: `4px 4px 0 ${THEME.couleurs.encre}`,
                            transform: `scale(${popCat})`,
                            opacity: popCat,
                          }}
                        >
                          {NOMS_CATEGORIES[cat] ?? cat.toUpperCase()}
                        </span>
                      );
                    })}
                  </div>

                  {/* Mini barre visuelle des 10 étapes (rappel du format quiz) */}
                  <div style={{ display: "flex", gap: 6, marginBottom: 14 }}>
                    {Array.from({ length: nombreQuestions }, (_, i) => (
                      <div
                        key={i}
                        style={{
                          flex: 1,
                          height: 11,
                          borderRadius: 4,
                          border: `2px solid ${THEME.couleurs.encre}`,
                          background: i === 0 ? THEME.couleurs.jauneUne : i >= nombreQuestions - 3 ? "#fecaca" : "#f3ead6",
                        }}
                      />
                    ))}
                  </div>
                </div>

                {/* Mini aperçu texte de la Question 1 */}
                <div
                  style={{
                    borderTop: "3px dashed rgba(20,20,20,0.32)",
                    paddingTop: 12,
                    fontFamily: "Georgia, 'Times New Roman', serif",
                    fontSize: 19,
                    lineHeight: 1.35,
                    color: THEME.couleurs.encreDouce,
                  }}
                >
                  <div style={{ fontWeight: 700, color: THEME.couleurs.encre, marginBottom: 4 }}>
                    Question 1 prête :
                  </div>
                  <div>{breves[0] ?? "Actualité France, Monde, Tech, Sport et Insolite."}</div>
                </div>
              </div>

              {/* COLONNE DROITE : brèves du matin, texte de remplissage et mots croisés */}
              <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 16 }}>
                <div
                  style={{
                    borderBottom: `3px solid ${THEME.couleurs.encre}`,
                    paddingBottom: 6,
                    fontFamily: "Georgia, 'Times New Roman', serif",
                    fontWeight: 900,
                    fontSize: 24,
                    color: THEME.couleurs.encre,
                  }}
                >
                  EN BREF CE MATIN
                </div>

                {(breves.length > 0
                  ? breves
                  : [
                      "Toute l'actualité vérifiée du matin en 10 questions rapides.",
                      "Un sans-faute ? Donne ton rang de rédaction en commentaire.",
                    ]
                ).map((texte, i) => (
                  <div
                    key={i}
                    style={{
                      fontFamily: "Georgia, 'Times New Roman', serif",
                      fontSize: 19,
                      lineHeight: 1.38,
                      color: THEME.couleurs.encreDouce,
                      borderLeft: `4px solid ${THEME.couleurs.encre}`,
                      paddingLeft: 12,
                    }}
                  >
                    {texte}
                  </div>
                ))}

                {/* Fausses lignes typographiques de quotidien en arrière-plan */}
                <div style={{ display: "flex", flexDirection: "column", gap: 11, marginTop: 6, opacity: 0.34 }}>
                  {[0.96, 0.88, 0.94, 0.72, 0.92, 0.85, 0.95, 0.64].map((ratio, idx) => (
                    <div
                      key={idx}
                      style={{
                        height: 8,
                        width: `${Math.round(ratio * 100)}%`,
                        background: THEME.couleurs.encre,
                        borderRadius: 2,
                      }}
                    />
                  ))}
                </div>

                {/* Mots croisés décoratifs */}
                <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 0, width: 196, marginTop: 6, border: `3px solid ${THEME.couleurs.encre}` }}>
                  {Array.from({ length: 49 }, (_, i) => {
                    const l = Math.floor(i / 7);
                    const c = i % 7;
                    const noire = (l * 3 + c * 5) % 7 === 0 || (l === 3 && c % 2 === 1);
                    return (
                      <div
                        key={i}
                        style={{
                          aspectRatio: "1",
                          background: noire ? THEME.couleurs.encre : "#fbf6ea",
                          border: "1px solid rgba(20,20,20,0.7)",
                        }}
                      />
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Filet de rubrique « EN IMAGES » dans le bas de page (habillé par les polaroïds) */}
            <div
              style={{
                position: "absolute",
                left: 34,
                right: 34,
                bottom: 352,
                borderTop: `3px solid ${THEME.couleurs.encre}`,
                paddingTop: 8,
                fontFamily: "Georgia, 'Times New Roman', serif",
                fontWeight: 900,
                fontSize: 18,
                letterSpacing: 1.4,
                color: THEME.couleurs.encreDouce,
              }}
            >
              LA SÉLECTION EN IMAGES
            </div>

            {/* Tampon encreur de la date */}
            {editionSpeciale ? null : (
              <TamponDate texte={formaterDateTampon(date)} sousTexte="ÉDITION DU" delai={Math.round(finApproche * 0.7)} />
            )}
          </div>

          {/* Polaroïds dynamiques scotchés en éventail dans la bande basse du journal */}
          {polaroids.map((q, idx) => {
            const slot = emplacementsPolaro[idx];
            if (!slot) return null;
            return (
              <PolaroidActu
                key={`${q.categorie}-${idx}`}
                question={q}
                couleur={couleurs[q.categorie] ?? COULEURS_DEFAUT[q.categorie] ?? "#2563eb"}
                x={slot.x}
                y={slot.y}
                angle={slot.angle}
                delai={slot.delai}
                largeur={slot.largeur}
                zIndex={slot.zIndex}
              />
            );
          })}
        </div>
      </AbsoluteFill>

      {/* Couche 4 & 5 : Étalonnage chaud + Grain papier (stop-motion 2 images) + Vignettage */}
      <FinitionPapier />

      {/* Fondu raccord final vers le papier crème de la Question 1 */}
      {raccordQ1 > 0 ? (
        <AbsoluteFill
          style={{
            backgroundColor: THEME.couleurs.fondTransition,
            opacity: raccordQ1,
            pointerEvents: "none",
          }}
        />
      ) : null}

      {/* Voix d'accroche et claquement d'ouverture */}
      <Sequence from={1} durationInFrames={fps} layout="none">
        <Audio src={staticFile("sons/fin.wav")} volume={0.32} />
      </Sequence>
      {audio ? (
        <Sequence from={DEBUT_VOIX} layout="none">
          <Audio src={staticFile(audio.fichier)} />
        </Sequence>
      ) : null}
    </AbsoluteFill>
  );
};

