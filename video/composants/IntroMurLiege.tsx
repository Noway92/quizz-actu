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
  random,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { ENCRE, FOND_PAPIER } from "../styles-carte";
import { chargerPolices, NOMS_CATEGORIES, POLICE } from "../theme";
import type { Audio as AudioDonnee } from "../types";

export type QuestionMur = { question: string; categorie: string; image?: string };

export type FondMur = "liege-dore" | "liege" | "liege-roux";
export type OrdreMur = "sequence" | "melange" | "centre" | "colonnes";

export interface PropsIntroMur {
  date?: string;
  accroche?: string;
  editionSpeciale?: boolean;
  audio?: AudioDonnee;
  questions?: QuestionMur[];
  couleurs?: Record<string, string>;
  // Forcer une variante (sinon tirée de la date, donc identique si on relance la même vidéo)
  variante?: Partial<VarianteMur>;
}

export type VarianteMur = {
  fond: FondMur;
  ordre: OrdreMur;
  modalHaut: boolean;
  sensInclinaison: 1 | -1;
};

const DEBUT_VOIX = 4;
const SERIF = "Georgia, 'Times New Roman', serif";
const JAUNE = "#ffc61a";
const COULEURS: Record<string, string> = {
  france: "#2563eb", monde: "#f97316", sport: "#16a34a", tech: "#7c3aed",
  culture: "#ec4899", insolite: "#eab308", economie: "#0891b2",
};
const MOIS = ["JANVIER", "FÉVRIER", "MARS", "AVRIL", "MAI", "JUIN", "JUILLET", "AOÛT", "SEPTEMBRE", "OCTOBRE", "NOVEMBRE", "DÉCEMBRE"];

const FONDS: Record<FondMur, { fond: string; point1: string; point2: string; texte: string; voile: string; cadre: string }> = {
  "liege-dore": { fond: "radial-gradient(ellipse at 50% 38%, #e0a85c 0%, #c4883f 58%, #9a6a35 100%)", point1: "rgba(70,40,12,0.38)", point2: "rgba(255,226,170,0.3)", texte: "#fffdf7", voile: "#9a6a35", cadre: "#7a4f1f" },
  liege: { fond: "radial-gradient(ellipse at 50% 40%, #d09a52 0%, #a8733a 60%, #80552b 100%)", point1: "rgba(60,35,12,0.38)", point2: "rgba(255,220,160,0.26)", texte: "#fffdf7", voile: "#80552b", cadre: "#6b4420" },
  "liege-roux": { fond: "radial-gradient(ellipse at 50% 38%, #c97d45 0%, #a85f33 60%, #7c4224 100%)", point1: "rgba(60,25,10,0.4)", point2: "rgba(255,200,150,0.24)", texte: "#fffdf7", voile: "#7c4224", cadre: "#5e3118" },
};
// Tirage déterministe : la même date donne toujours la même intro, deux dates différentes donnent presque toujours deux intros différentes.
export const choisirVarianteMur = (date: string): VarianteMur => {
  const pick = <T,>(cle: string, valeurs: T[], poids?: number[]): T => {
    const r = random(`mur-${date}-${cle}`);
    if (!poids) return valeurs[Math.min(valeurs.length - 1, Math.floor(r * valeurs.length))];
    const total = poids.reduce((a, b) => a + b, 0);
    let cumul = 0;
    for (let i = 0; i < valeurs.length; i++) {
      cumul += poids[i] / total;
      if (r < cumul) return valeurs[i];
    }
    return valeurs[valeurs.length - 1];
  };
  return {
    fond: pick<FondMur>("fond", ["liege-dore", "liege", "liege-roux"], [3, 3, 2]),
    ordre: pick<OrdreMur>("ordre", ["sequence", "melange", "centre", "colonnes"]),
    modalHaut: pick("modal", [true, false]),
    sensInclinaison: pick<1 | -1>("sens", [1, -1]),
  };
};

const dateLongue = (iso: string) => {
  const [a, m, j] = iso.split("-").map(Number);
  return `${j === 1 ? "1ER" : j} ${MOIS[(m || 1) - 1]} ${a}`;
};
const tronquer = (texte: string, max: number) => {
  if (texte.length <= max) return texte;
  const coupe = texte.slice(0, max - 1);
  const i = coupe.lastIndexOf(" ");
  return `${(i > max * 0.55 ? coupe.slice(0, i) : coupe).trimEnd()}…`;
};
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

// Six polaroïds en zigzag, dans les zones sûres TikTok (marge droite 130 px, bas libre)
const NB_CARTES = 6;
const CARTE = { l: 392, h: 352, photo: 212, chin: 118 };
const COLONNES_X = [60, 500];
const LIGNE_Y0 = 330;
const LIGNE_PAS = 352;

const placer = (i: number, date: string, sens: number) => {
  const col = i % 2;
  const ligne = Math.floor(i / 2);
  const jx = (random(`mur-${date}-jx${i}`) - 0.5) * 20;
  const jy = (random(`mur-${date}-jy${i}`) - 0.5) * 14 + (col === 1 ? 34 : 0);
  const rot = (random(`mur-${date}-r${i}`) - 0.5) * 6 + (col === 0 ? -1 : 1) * sens * 2.2;
  return { x: COLONNES_X[col] + jx, y: LIGNE_Y0 + ligne * LIGNE_PAS + jy, rot };
};

const rangApparition = (n: number, ordre: OrdreMur, date: string): number[] => {
  const indices = Array.from({ length: n }, (_, i) => i);
  if (ordre === "sequence") return indices;
  if (ordre === "colonnes") return [...indices].sort((a, b) => (a % 2) - (b % 2) || a - b);
  if (ordre === "centre") return [...indices].sort((a, b) => Math.abs(a - (n - 1) / 2) - Math.abs(b - (n - 1) / 2) || a - b);
  return [...indices].sort((a, b) => random(`mur-${date}-o${a}`) - random(`mur-${date}-o${b}`));
};

// Garde 6 questions bien réparties sur les 10 (la première toujours), de préférence illustrées
export const choisirCartes = (questions: QuestionMur[], nb = NB_CARTES): { q: QuestionMur; numero: number }[] => {
  const n = questions.length;
  if (n <= nb) return questions.map((q, i) => ({ q, numero: i + 1 }));
  const choisis = new Set<number>([0]);
  for (let k = 1; k < nb; k++) {
    let i = Math.round((k * (n - 1)) / (nb - 1));
    for (let d = 0; d < n && (choisis.has(i) || !questions[i]?.image); d++) {
      const essai = [i + d, i - d].find((x) => x >= 0 && x < n && !choisis.has(x) && questions[x].image);
      if (essai !== undefined) { i = essai; break; }
    }
    if (!choisis.has(i)) choisis.add(i);
    else for (let x = 0; x < n && choisis.size <= k; x++) choisis.add(x);
  }
  return [...choisis].sort((a, b) => a - b).slice(0, nb).map((i) => ({ q: questions[i], numero: i + 1 }));
};

// Épingle côté gouttière (haut-droit pour la colonne de gauche, haut-gauche pour l'autre) : le fil passe entre les colonnes sans zébrer les photos
const pointEpingle = (i: number, p: { x: number; y: number }): [number, number] => [i % 2 === 0 ? p.x + CARTE.l - 52 : p.x + 97, p.y + 8];

// Courbe d'un fil légèrement détendu entre deux épingles
const cheminFil = (x1: number, y1: number, x2: number, y2: number) => {
  const mx = (x1 + x2) / 2;
  const my = (y1 + y2) / 2 + Math.min(70, Math.hypot(x2 - x1, y2 - y1) * 0.14);
  return `M ${x1} ${y1} Q ${mx} ${my} ${x2} ${y2}`;
};

const Pastille = ({ cat, couleurs, taille }: { cat: string; couleurs?: Record<string, string>; taille: number }) => (
  <span
    style={{
      display: "inline-block", background: couleurs?.[cat] ?? COULEURS[cat] ?? "#2563eb", color: "#fff", fontWeight: 900, fontSize: taille,
      padding: `${taille * 0.18}px ${taille * 0.55}px`, borderRadius: taille * 0.3, border: `${Math.max(3, taille * 0.12)}px solid ${ENCRE}`,
      boxShadow: `${taille * 0.15}px ${taille * 0.15}px 0 ${ENCRE}`, letterSpacing: 0.5,
    }}
  >
    {NOMS_CATEGORIES[cat] ?? cat.toUpperCase()}
  </span>
);

// « Phrase d'accroche. Suite. » -> grande phrase + suite en plus petit
const decouperAccroche = (texte: string): [string, string] => {
  const m = texte.match(/^(.+?[.!?…])\s+(.+)$/);
  return m ? [m[1], m[2]] : [texte, ""];
};

export const IntroMurLiege = ({
  date = "2026-11-29",
  accroche = "L'actu du jour en 10 défis chrono !",
  editionSpeciale = false,
  audio,
  questions = [],
  couleurs,
  variante,
}: PropsIntroMur) => {
  const [h] = useState(() => delayRender("polices-mur"));
  useEffect(() => {
    chargerPolices().catch(() => undefined).finally(() => continueRender(h));
  }, [h]);
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const v: VarianteMur = { ...choisirVarianteMur(date), ...variante };
  const style = FONDS[v.fond];
  const cartes = choisirCartes(questions);
  const n = cartes.length;
  const ordreCartes = rangApparition(n, v.ordre, date);
  // La carte 1 (cible de la caméra) apparaît toujours en premier
  const rang = ordreCartes.map((_, i) => (i === 0 ? 0 : 1 + ordreCartes.filter((j) => j !== 0).indexOf(i)));
  const [phrase, suite] = decouperAccroche(accroche);

  // Chronologie : cartes épinglées sur la première moitié, caméra selon la variante, plongée finale sur la carte 1
  const finCartes = Math.round(durationInFrames * 0.5);
  const pasCarte = n > 1 ? Math.max(3, Math.min(9, (finCartes - 4) / n)) : 3;
  const debutCarte = (i: number) => rang[i] * pasCarte;

  const carte1 = placer(0, date, v.sensInclinaison);
  const cx = carte1.x + CARTE.l / 2;
  const cy = carte1.y + CARTE.h / 2;
  // Départ en gros plan sur la carte 1, puis la caméra recule peu à peu jusqu'à voir tout le mur
  const finRecul = Math.round(durationInFrames * 0.5);
  const p = interpolate(frame, [0, finRecul], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const k = 1 - p;
  // Poussée lente continue : l'image ne se fige jamais, même quand l'intro est longue
  const echelle = interpolate(p, [0, 1], [2.1, 1]) * (1 + interpolate(frame, [0, durationInFrames], [0, 0.05], clamp));
  const tx = (540 - cx) * k;
  const ty = (900 - cy) * k;  const deriveX = Math.sin(frame / 22) * 5;
  const deriveY = Math.cos(frame / 27) * 5;

  // Le « modal » QUIZ ACTU arrive quand le mur est entièrement dévoilé et assombrit le fond
  const debutModal = Math.round(durationInFrames * 0.5);
  const modal = spring({ frame: Math.max(0, frame - debutModal), fps, config: { damping: 12, stiffness: 150, mass: 0.9 } });
  const voile = interpolate(frame, [debutModal - 2, debutModal + 10], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });  const suiteEntree = spring({ frame: Math.max(0, frame - debutModal - Math.round(fps * 0.5)), fps, config: { damping: 12, stiffness: 170 } });
  const fondu = interpolate(frame, [durationInFrames - 9, durationInFrames - 1], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  const pas = Math.floor(frame / 2);
  const grain = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='220' height='220' filter='url(%23n)' opacity='0.55'/%3E%3C/svg%3E")`;
  const couleurDe = (cat: string) => couleurs?.[cat] ?? COULEURS[cat] ?? "#2563eb";

  return (
    <AbsoluteFill style={{ background: style.voile, overflow: "hidden", fontFamily: POLICE }}>
      <AbsoluteFill style={{ background: style.fond }} />
      <AbsoluteFill
        style={{
          backgroundImage: `radial-gradient(${style.point1} 2px, transparent 3px), radial-gradient(${style.point2} 2px, transparent 3px), radial-gradient(${style.point1} 1px, transparent 2px)`,
          backgroundSize: "26px 26px, 38px 38px, 17px 23px", backgroundPosition: "0 0, 13px 17px, 5px 9px",
        }}
      />
      <AbsoluteFill style={{ border: `26px solid ${style.cadre}`, boxShadow: "inset 0 0 60px rgba(30,14,4,0.55)", pointerEvents: "none", zIndex: 5 }} />
      <AbsoluteFill style={{ transform: `translate(${tx + deriveX}px, ${ty + deriveY}px) scale(${echelle})`, transformOrigin: `${cx}px ${cy}px` }}>
        {cartes.map(({ q, numero }, i) => {
          const p = placer(i, date, v.sensInclinaison);
          const s = spring({ frame: Math.max(0, frame - debutCarte(i)), fps, config: { damping: 11, stiffness: 200, mass: 0.75 } });
          const couleur = couleurDe(q.categorie);
          const balancement = Math.sin(frame / 24 + i * 1.7) * 0.7;
          const tour = frame - (Math.round(durationInFrames * 0.45) + i * 9);
          const bosse = tour > 0 && tour < 14 ? Math.sin((tour / 14) * Math.PI) * 0.035 : 0;
          return (
            <div
              key={i}
              style={{
                position: "absolute", left: p.x, top: p.y, width: CARTE.l, height: CARTE.h, background: "#fffdf8", border: `5px solid ${ENCRE}`,
                boxSizing: "border-box", boxShadow: "14px 20px 24px rgba(30,14,4,0.5)", padding: "12px 12px 0",
                transform: `rotate(${p.rot + balancement * s}deg) scale(${interpolate(s, [0, 1], [1.5, 1]) + bosse})`, opacity: s, transformOrigin: "50% 3%",
              }}
            >
              <div
                style={{
                  position: "absolute", top: -11, ...(i % 2 === 0 ? { right: 33 } : { left: 78 }), width: 38, height: 38, borderRadius: 19, zIndex: 3,
                  background: `radial-gradient(circle at 35% 30%, #ffffffaa, ${couleur} 45%, ${ENCRE} 130%)`, boxShadow: "3px 6px 6px rgba(0,0,0,0.45)", border: `3px solid ${ENCRE}`,
                }}
              />
              <div style={{ position: "relative", height: CARTE.photo, border: `4px solid ${ENCRE}`, overflow: "hidden", background: couleur }}>
                {q.image ? <Img src={staticFile(q.image)} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : null}
                <div style={{ position: "absolute", left: 0, top: 0, background: ENCRE, color: "#fff", fontWeight: 900, fontSize: 44, lineHeight: 1, padding: "6px 16px 8px", borderBottomRightRadius: 12 }}>{numero}</div>
              </div>
              <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: CARTE.chin, background: couleur, borderTop: `5px solid ${ENCRE}`, padding: "8px 14px", display: "flex", flexDirection: "column", justifyContent: "center", gap: 6 }}>
                <div style={{ fontFamily: SERIF, fontWeight: 700, fontSize: 20, lineHeight: 1.15, color: "#fff", textShadow: "0 2px 0 rgba(0,0,0,0.45)" }}>{tronquer(q.question, 56)}</div>
                <div><Pastille cat={q.categorie} couleurs={couleurs} taille={18} /></div>
              </div>
            </div>
          );
        })}

        {/* Fil rouge : relie les cartes dans l'ordre des questions, d'épingle en épingle */}
        <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
          {cartes.slice(0, -1).map((_, i) => {
            const a = placer(i, date, v.sensInclinaison);
            const b = placer(i + 1, date, v.sensInclinaison);
            const t0 = debutCarte(i + 1) + 2;
            const prog = interpolate(frame, [t0, t0 + 10], [0, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
            const d = cheminFil(...pointEpingle(i, a), ...pointEpingle(i + 1, b));
            return (
              <g key={i}>
                <path d={d} fill="none" stroke="rgba(40,10,6,0.35)" strokeWidth={9} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - prog} transform="translate(5 8)" />
                <path d={d} fill="none" stroke="#d3261c" strokeWidth={6} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - prog} />
              </g>
            );
          })}
        </svg>

      </AbsoluteFill>

      <AbsoluteFill style={{ background: "rgba(28,13,4,0.66)", opacity: voile, zIndex: 6 }} />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: v.modalHaut ? "flex-start" : "center", paddingTop: v.modalHaut ? 250 : 0, zIndex: 7, pointerEvents: "none" }}>
        <div style={{ width: 900, textAlign: "center", opacity: modal, transform: `scale(${interpolate(modal, [0, 1], [0.55, 1])}) rotate(${v.sensInclinaison * -2}deg)` }}>
          <div
            style={{
              display: "inline-block", background: editionSpeciale ? "#dc2626" : JAUNE, color: editionSpeciale ? "#fff" : ENCRE,
              border: `10px solid ${ENCRE}`, boxShadow: `16px 16px 0 ${ENCRE}`, fontWeight: 900, fontSize: 150, padding: "4px 50px", letterSpacing: 4, lineHeight: 1.1,
            }}
          >
            QUIZ ACTU
          </div>
          <div style={{ marginTop: 22, fontFamily: SERIF, fontWeight: 900, fontSize: 40, color: "#fffdf7", textShadow: `0 4px 0 ${ENCRE}`, letterSpacing: 3 }}>
            {editionSpeciale ? "● FLASH INFO · " : ""}{dateLongue(date)}
          </div>
          <div
            style={{
              position: "relative", marginTop: 34, background: "#fffdf7", border: `7px solid ${ENCRE}`, boxShadow: `10px 10px 0 ${ENCRE}`, color: ENCRE, fontWeight: 900,
              padding: "16px 30px 20px", lineHeight: 1.12, transform: `rotate(${v.sensInclinaison * 1.4}deg)`,
            }}
          >
            <div style={{ position: "absolute", top: -17, left: "50%", marginLeft: -45, width: 90, height: 28, background: "rgba(247,215,116,0.88)", transform: "rotate(-3deg)" }} />
            <div style={{ fontSize: 50 }}>{phrase}</div>
            {suite ? <div style={{ fontSize: 38, color: "#b91c1c", marginTop: 10, opacity: suiteEntree, transform: `scale(${interpolate(suiteEntree, [0, 1], [0.85, 1])})` }}>{suite}</div> : null}
          </div>
        </div>
      </AbsoluteFill>      <AbsoluteFill
        style={{
          pointerEvents: "none", backgroundImage: grain, backgroundSize: "220px 220px", backgroundPosition: `${(pas * 37) % 220}px ${(pas * 61) % 220}px`,
          opacity: 0.07, mixBlendMode: "multiply",
        }}
      />
      <AbsoluteFill style={{ pointerEvents: "none", background: "radial-gradient(ellipse at 50% 46%, transparent 58%, rgba(18,11,6,0.34) 100%)" }} />
      {fondu > 0 ? <AbsoluteFill style={{ background: FOND_PAPIER, opacity: fondu, pointerEvents: "none" }} /> : null}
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