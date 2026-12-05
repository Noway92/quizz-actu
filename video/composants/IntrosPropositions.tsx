import { useEffect, useState, type ReactNode } from "react";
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
import type { Audio as AudioDonnee } from "../types";

export type QuestionApercu = { question: string; categorie: string; image?: string };

export interface PropsProposition {
  date?: string;
  accroche?: string;
  editionSpeciale?: boolean;
  audio?: AudioDonnee;
  questions?: QuestionApercu[];
  couleurs?: Record<string, string>;
}

const DEBUT_VOIX = 4;
const SERIF = "Georgia, 'Times New Roman', serif";
const ROUGE = "#d62828";
const JAUNE = "#ffc61a";
const COULEURS: Record<string, string> = {
  france: "#2563eb", monde: "#f97316", sport: "#16a34a", tech: "#7c3aed",
  culture: "#ec4899", insolite: "#eab308", economie: "#0891b2",
};
const MOIS = ["JANVIER", "FÉVRIER", "MARS", "AVRIL", "MAI", "JUIN", "JUILLET", "AOÛT", "SEPTEMBRE", "OCTOBRE", "NOVEMBRE", "DÉCEMBRE"];

export const QUESTIONS_DEMO: QuestionApercu[] = [
  { categorie: "france", image: "images/q1.jpg", question: "Combien de matchs consécutifs sans victoire le Stade Rennais a-t-il enchaînés ?" },
  { categorie: "sport", image: "images/q2.jpg", question: "Qui a inscrit le deuxième but d'Auxerre-OM sur penalty ?" },
  { categorie: "sport", image: "images/q3.jpg", question: "Où se déroulait le sprint de biathlon remporté par Éric Perrot ?" },
  { categorie: "france", image: "images/q4.jpg", question: "Quel montant de prime carburant réclament les syndicats ?" },
  { categorie: "economie", image: "images/q5.jpg", question: "En quelle année la Grèce a-t-elle subi sa débâcle financière ?" },
  { categorie: "tech", image: "images/q6.jpg", question: "Quel dispositif électronique Lucia porte-t-elle à l'oreille ?" },
  { categorie: "monde", image: "images/q7.jpg", question: "Combien de sportifs français ont été arrêtés au Championnat ?" },
  { categorie: "insolite", image: "images/q8.jpg", question: "À quelle heure était annoncée la représentation ?" },
  { categorie: "monde", image: "images/q9.jpg", question: "Qui a déclaré sur CNBC que Nvidia sans Jensen Huang ne serait rien ?" },
  { categorie: "monde", image: "images/q10.jpg", question: "Où se situe le 30e restaurant inauguré par les frères ?" },
];

export const PROPS_DEMO: PropsProposition = {
  date: "2026-11-29",
  accroche: "Le Stade Rennais enchaîne les défaites… mais combien ?",
  editionSpeciale: false,
  audio: { fichier: "audio/intro.wav", duree: 3.4687916666666667 },
  questions: QUESTIONS_DEMO,
  couleurs: COULEURS,
};

const dateLongue = (iso: string) => {
  const [a, m, j] = iso.split("-").map(Number);
  return `${j === 1 ? "1ER" : j} ${MOIS[(m || 1) - 1]} ${a}`;
};
const dateCourte = (iso: string) => {
  const [, m, j] = iso.split("-").map(Number);
  return `${String(j).padStart(2, "0")}.${String(m).padStart(2, "0")}`;
};
const nomCat = (c: string) => NOMS_CATEGORIES[c] ?? c.toUpperCase();
const couleurCat = (c: string, couleurs?: Record<string, string>) => couleurs?.[c] ?? COULEURS[c] ?? "#2563eb";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const sortie = Easing.out(Easing.cubic);
const entree = Easing.inOut(Easing.cubic);

/* Cadre commun : polices, grain, vignette, son d'ouverture, voix et fondu final vers le papier crème de la Q1 */
const Cadre = ({
  audio, children, fond = FOND_PAPIER, sombre = false,
}: { audio?: AudioDonnee; children: ReactNode; fond?: string; sombre?: boolean }) => {
  const [h] = useState(() => delayRender("polices-intro"));
  useEffect(() => {
    chargerPolices().catch(() => undefined).finally(() => continueRender(h));
  }, [h]);
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const fondu = interpolate(frame, [durationInFrames - 9, durationInFrames - 1], [0, 1], { ...clamp, easing: sortie });
  const pas = Math.floor(frame / 2);
  const grain = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='220' height='220'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='220' height='220' filter='url(%23n)' opacity='0.55'/%3E%3C/svg%3E")`;
  return (
    <AbsoluteFill style={{ background: fond, overflow: "hidden", fontFamily: POLICE }}>
      {children}
      <AbsoluteFill
        style={{
          pointerEvents: "none", backgroundImage: grain, backgroundSize: "220px 220px",
          backgroundPosition: `${(pas * 37) % 220}px ${(pas * 61) % 220}px`, opacity: sombre ? 0.09 : 0.055,
          mixBlendMode: sombre ? "overlay" : "multiply",
        }}
      />
      <AbsoluteFill
        style={{ pointerEvents: "none", background: `radial-gradient(ellipse at 50% 46%, transparent 58%, rgba(18,11,6,${sombre ? 0.5 : 0.26}) 100%)` }}
      />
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

const Pastille = ({ cat, couleurs, taille = 30, rot = 0 }: { cat: string; couleurs?: Record<string, string>; taille?: number; rot?: number }) => (
  <span
    style={{
      display: "inline-block", background: couleurCat(cat, couleurs), color: "#fff", fontWeight: 900, fontSize: taille,
      padding: `${taille * 0.22}px ${taille * 0.6}px`, borderRadius: taille * 0.3, border: `${Math.max(3, taille * 0.12)}px solid ${ENCRE}`,
      boxShadow: `${taille * 0.2}px ${taille * 0.2}px 0 ${ENCRE}`, transform: `rotate(${rot}deg)`, letterSpacing: 1,
    }}
  >
    {nomCat(cat)}
  </span>
);

/* ============================================================================
 * IDÉE 1 — « LA ROTATIVE » : la une tourne sur elle-même (montage classique des films de presse),
 * entourée de bandes de papier qui défilent, puis se plaque sur l'écran.
 * ========================================================================== */
const Une = ({ date, accroche, editionSpeciale, photos = [], couleurs }: { date: string; accroche: string; editionSpeciale: boolean; photos?: QuestionApercu[]; couleurs?: Record<string, string> }) => (
  <div
    style={{
      width: 860, height: 1180, background: "#f5ecda", border: `8px solid ${ENCRE}`, borderRadius: 10,
      padding: "30px 38px", boxSizing: "border-box", display: "flex", flexDirection: "column", color: ENCRE,
    }}
  >
    <div style={{ display: "flex", justifyContent: "space-between", fontFamily: SERIF, fontWeight: 700, fontSize: 24, borderBottom: `4px solid ${ENCRE}`, paddingBottom: 10 }}>
      <span>LE QUOTIDIEN</span><span>{dateLongue(date)}</span><span>N° 2026</span>
    </div>
    <div
      style={{
        marginTop: 26, textAlign: "center", background: editionSpeciale ? "#dc2626" : JAUNE, color: editionSpeciale ? "#fff" : ENCRE,
        border: `8px solid ${ENCRE}`, boxShadow: `12px 12px 0 ${ENCRE}`, fontWeight: 900, fontSize: 130, lineHeight: 1.05, padding: "6px 0", letterSpacing: 3,
      }}
    >
      QUIZ ACTU
    </div>
    <div style={{ borderTop: `6px solid ${ENCRE}`, borderBottom: `2px solid ${ENCRE}`, height: 12, margin: "28px 0" }} />
    <div style={{ fontWeight: 900, fontSize: 70, lineHeight: 1.08, textAlign: "center" }}>{accroche}</div>
    <div style={{ marginTop: "auto", display: "flex", gap: 18 }}>
      {photos.slice(0, 3).map((q, i) => (
        <div key={i} style={{ flex: 1, background: "#fffdf8", border: `4px solid ${ENCRE}`, padding: 8, boxShadow: "6px 8px 0 rgba(20,20,20,0.25)", transform: `rotate(${[-2.5, 1.5, -1][i]}deg)` }}>
          <Img src={staticFile(q.image!)} style={{ width: "100%", height: 230, objectFit: "cover", border: `3px solid ${ENCRE}` }} />
          <div style={{ marginTop: 8 }}><Pastille cat={q.categorie} couleurs={couleurs} taille={22} /></div>
        </div>
      ))}
    </div>
  </div>
);

export const IntroRotative = ({ date = PROPS_DEMO.date!, accroche = PROPS_DEMO.accroche!, editionSpeciale = false, audio, questions = QUESTIONS_DEMO, couleurs }: PropsProposition) => {
  const photosUne = questions.filter((q) => q.image).slice(0, 3);
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const fin = Math.round(durationInFrames * 0.52);
  const p = interpolate(frame, [0, fin], [0, 1], { ...clamp, easing: Easing.out(Easing.exp) });
  const rotY = interpolate(p, [0, 1], [-560, 0]);
  const echelle = interpolate(p, [0, 1], [0.3, 0.78]);
  const rotZ = interpolate(p, [0, 1], [-540, -2.5]);
  const zoom = interpolate(frame, [fin, durationInFrames - 4], [1, 1.07], { ...clamp, easing: entree });
  const bandes = [-1, 1, -1, 1, -1, 1, -1];
  return (
    <Cadre audio={audio} fond="#e6d9bd">
      {/* Bandes de papier qui défilent en fond (la rotative qui tourne) */}
      <AbsoluteFill style={{ transform: "rotate(-12deg) scale(1.3)" }}>
        {bandes.map((sens, i) => (
          <div
            key={i}
            style={{
              position: "absolute", left: -400, right: -400, top: i * 300 - 60, height: 250,
              background: i % 2 ? "#f2e8d0" : "#e9dcbc", borderTop: `4px solid ${ENCRE}`, borderBottom: `4px solid ${ENCRE}`,
              display: "flex", alignItems: "center", gap: 60, whiteSpace: "nowrap", overflow: "hidden",
              transform: `translateX(${sens * ((frame * 38) % 700)}px)`,
            }}
          >
            {Array.from({ length: 12 }, (_, k) => (
              <span key={k} style={{ fontFamily: SERIF, fontWeight: 900, fontSize: 120, color: ENCRE, opacity: 0.1 }}>QUIZ ACTU</span>
            ))}
          </div>
        ))}
      </AbsoluteFill>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 45%, rgba(255,240,200,0.55), transparent 62%)" }} />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", perspective: 1800 }}>
        <div
          style={{
            transform: `scale(${echelle * zoom}) rotateZ(${rotZ}deg) rotateY(${rotY}deg)`,
            filter: `drop-shadow(0 ${interpolate(p, [0, 1], [10, 38])}px ${interpolate(p, [0, 1], [10, 34])}px rgba(30,16,6,0.5))`,
          }}
        >
          <Une date={date} accroche={accroche} editionSpeciale={editionSpeciale} photos={photosUne} couleurs={couleurs} />
        </div>
      </AbsoluteFill>
      {/* Tampon final */}
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "flex-end", paddingBottom: 250 }}>
        {(() => {
          const s = spring({ frame: Math.max(0, frame - fin), fps, config: { damping: 11, stiffness: 260, mass: 0.75 } });
          return (
            <div
              style={{
                transform: `rotate(-6deg) scale(${interpolate(s, [0, 1], [2, 1])})`, opacity: frame < fin ? 0 : 0.95,
                border: `7px solid ${ROUGE}`, color: ROUGE, padding: "8px 34px", borderRadius: 12, fontWeight: 900, fontSize: 60,
                letterSpacing: 4, background: "rgba(255,250,240,0.9)",
              }}
            >
              10 QUESTIONS · 3 S
            </div>
          );
        })()}
      </AbsoluteFill>
    </Cadre>
  );
};

/* ============================================================================
 * IDÉE 2 — « LA DÉPÊCHE » : téléscripteur sombre. FLASH INFO rouge, l'accroche est tapée à la machine,
 * puis l'écran se déchire vers le papier crème.
 * ========================================================================== */
export const IntroDepeche = ({ date = PROPS_DEMO.date!, accroche = PROPS_DEMO.accroche!, editionSpeciale = false, audio }: PropsProposition) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const debutFrappe = Math.round(fps * 0.55);
  const rythme = Math.max(1, Math.floor((durationInFrames * 0.52 - debutFrappe) / accroche.length * 1000) / 1000);
  const nb = Math.max(0, Math.min(accroche.length, Math.floor((frame - debutFrappe) / Math.min(rythme, 1.1))));
  const curseur = Math.floor(frame / 8) % 2 === 0;
  const flash = interpolate(frame, [0, 4, 9], [0, 1, 0], clamp);
  const bandeau = spring({ frame, fps, config: { damping: 14, stiffness: 200 } });
  const tremble = frame < 12 ? Math.sin(frame * 9) * 5 : 0;
  const heure = "06:00";
  const rouge = editionSpeciale ? "#ff3b30" : "#ff4d3d";
  return (
    <Cadre audio={audio} fond="#0d1117" sombre>
      <AbsoluteFill style={{ backgroundImage: "repeating-linear-gradient(0deg, rgba(255,255,255,0.03) 0 2px, transparent 2px 6px)" }} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 35%, rgba(255,77,61,0.22), transparent 55%)" }} />
      <div style={{ position: "absolute", left: 60, right: 60, top: 330, transform: `translateX(${tremble}px)` }}>
        <div
          style={{
            background: rouge, color: "#fff", fontWeight: 900, fontSize: 64, letterSpacing: 5, padding: "16px 30px",
            transform: `scaleX(${bandeau})`, transformOrigin: "0 50%", border: "6px solid #fff",
          }}
        >
          ● {editionSpeciale ? "FLASH INFO · ÉDITION SPÉCIALE" : "FLASH INFO"}
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", marginTop: 22, fontFamily: "'Courier New', monospace", color: "#8b98a9", fontSize: 34, fontWeight: 700 }}>
          <span>AFP/QUIZ · {dateCourte(date)}</span><span>{heure} PARIS</span>
        </div>
        <div style={{ borderTop: "3px dashed #3a4656", margin: "22px 0 40px" }} />
        <div style={{ fontFamily: "'Courier New', monospace", color: "#7ee787", fontSize: 40, fontWeight: 700, marginBottom: 26 }}>
          &gt; ACTU DU JOUR — 10 QUESTIONS
        </div>
        <div style={{ fontFamily: "'Courier New', monospace", color: "#f5f1e6", fontWeight: 700, fontSize: 78, lineHeight: 1.22, minHeight: 520 }}>
          {accroche.slice(0, nb)}
          <span style={{ display: "inline-block", width: 34, height: 70, background: curseur ? "#f5f1e6" : "transparent", marginLeft: 6, verticalAlign: "-8px" }} />
        </div>
        <div style={{ marginTop: 70, display: "flex", gap: 20 }}>
          {["QUIZ ACTU", "3 SECONDES", "CHRONO"].map((m, i) => {
            const s = spring({ frame: Math.max(0, frame - Math.round(durationInFrames * 0.5) - i * 4), fps, config: { damping: 12, stiffness: 190 } });
            return (
              <div key={m} style={{ transform: `scale(${s})`, background: i === 0 ? JAUNE : "transparent", color: i === 0 ? ENCRE : "#f5f1e6", border: "4px solid #f5f1e6", fontWeight: 900, fontSize: 40, padding: "8px 20px" }}>
                {m}
              </div>
            );
          })}
        </div>
      </div>
      <AbsoluteFill style={{ background: "#fff", opacity: flash * 0.55, pointerEvents: "none" }} />
    </Cadre>
  );
};

/* ============================================================================
 * IDÉE 3 — « LE MUR DE LIÈGE » : photos du jour épinglées, fil rouge qui les relie, caméra qui glisse
 * de photo en photo puis recule sur la manchette QUIZ ACTU.
 * ========================================================================== */
export const IntroLiege = ({ date = PROPS_DEMO.date!, accroche = PROPS_DEMO.accroche!, audio, questions = QUESTIONS_DEMO, couleurs }: PropsProposition) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const photos = questions.filter((q) => q.image).slice(0, 6);
  const pos = [
    { x: 150, y: 330, r: -7 }, { x: 640, y: 250, r: 5 }, { x: 120, y: 900, r: 4 },
    { x: 640, y: 820, r: -5 }, { x: 330, y: 1300, r: 6 }, { x: 700, y: 1330, r: -4 },
  ];
  const L = 330, H = 400;
  const t = interpolate(frame, [0, durationInFrames - 20], [0, 1], { ...clamp, easing: Easing.inOut(Easing.sin) });
  const zoom = interpolate(t, [0, 0.3, 1], [1.5, 1.55, 0.92]);
  const camX = interpolate(t, [0, 0.3, 1], [-140, 180, 0]);
  const camY = interpolate(t, [0, 0.3, 1], [-180, -380, 40]);
  const titre = spring({ frame: Math.max(0, frame - Math.round(durationInFrames * 0.45)), fps, config: { damping: 12, stiffness: 150, mass: 0.9 } });
  return (
    <Cadre audio={audio} fond="#a9783f">
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 40%, #c8924f 0%, #9a6a35 60%, #7a5028 100%)" }} />
      <AbsoluteFill style={{ backgroundImage: "radial-gradient(rgba(60,35,12,0.35) 2px, transparent 3px), radial-gradient(rgba(255,220,160,0.22) 2px, transparent 3px)", backgroundSize: "26px 26px, 38px 38px", backgroundPosition: "0 0, 13px 17px" }} />
      <AbsoluteFill style={{ transform: `translate(${camX}px, ${camY}px) scale(${zoom})`, transformOrigin: "50% 45%" }}>
        {/* Fil rouge reliant les photos */}
        <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
          {pos.slice(0, photos.length - 1).map((a, i) => {
            const b = pos[i + 1];
            const prog = interpolate(frame, [10 + i * 7, 22 + i * 7], [0, 1], clamp);
            const x1 = a.x + L / 2, y1 = a.y + 18, x2 = b.x + L / 2, y2 = b.y + 18;
            return (
              <line key={i} x1={x1} y1={y1} x2={x1 + (x2 - x1) * prog} y2={y1 + (y2 - y1) * prog} stroke="#c0221a" strokeWidth={6} strokeLinecap="round" />
            );
          })}
        </svg>
        {photos.map((q, i) => {
          const p = pos[i];
          const s = spring({ frame: Math.max(0, frame - 3 - i * 5), fps, config: { damping: 11, stiffness: 190, mass: 0.8 } });
          return (
            <div
              key={i}
              style={{
                position: "absolute", left: p.x, top: p.y, width: L, height: H, background: "#fffdf8", padding: "14px 14px 0",
                boxSizing: "border-box", border: `4px solid ${ENCRE}`, boxShadow: "14px 20px 24px rgba(40,22,8,0.45)",
                transform: `rotate(${p.r}deg) scale(${interpolate(s, [0, 1], [1.5, 1])})`, opacity: s,
              }}
            >
              <div style={{ position: "absolute", top: -14, left: "50%", marginLeft: -16, width: 32, height: 32, borderRadius: 16, background: "radial-gradient(circle at 35% 30%, #ff8a7a, #c0221a 60%, #7d120c)", boxShadow: "3px 5px 5px rgba(0,0,0,0.4)" }} />
              <Img src={staticFile(q.image!)} style={{ width: "100%", height: 280, objectFit: "cover", border: `3px solid ${ENCRE}` }} />
              <div style={{ marginTop: 14 }}><Pastille cat={q.categorie} couleurs={couleurs} taille={26} /></div>
            </div>
          );
        })}
      </AbsoluteFill>
      <AbsoluteFill style={{ background: "rgba(36,20,8,0.72)", opacity: titre }} />
      {/* Manchette finale */}
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
        <div style={{ transform: `scale(${interpolate(titre, [0, 1], [0.4, 1])}) rotate(-3deg)`, opacity: titre, textAlign: "center" }}>
          <div style={{ background: JAUNE, border: `9px solid ${ENCRE}`, boxShadow: `16px 16px 0 ${ENCRE}`, fontWeight: 900, fontSize: 150, padding: "10px 50px", color: ENCRE, letterSpacing: 4 }}>QUIZ ACTU</div>
          <div style={{ marginTop: 40, background: "#fffdf7", border: `7px solid ${ENCRE}`, boxShadow: `10px 10px 0 ${ENCRE}`, fontWeight: 900, fontSize: 56, padding: "18px 30px", maxWidth: 840, color: ENCRE, lineHeight: 1.12 }}>{accroche}</div>
          <div style={{ marginTop: 26, fontFamily: SERIF, fontWeight: 900, fontSize: 38, color: "#fffdf7", textShadow: `0 3px 0 ${ENCRE}` }}>{dateLongue(date)}</div>
        </div>
      </AbsoluteFill>
    </Cadre>
  );
};

/* ============================================================================
 * IDÉE 4 — « LA GRILLE DES 10 » : 10 tuiles numérotées aux couleurs des catégories se retournent pour
 * montrer les photos ; elles se resserrent sur la tuile 1 qui devient la Q1.
 * ========================================================================== */
export const IntroGrille = ({ date = PROPS_DEMO.date!, accroche = PROPS_DEMO.accroche!, audio, questions = QUESTIONS_DEMO, couleurs }: PropsProposition) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const colonnes = 2, T_L = 440, T_H = 190, G = 18;
  const debutZoom = durationInFrames - 26;
  const zoom = interpolate(frame, [debutZoom, durationInFrames - 3], [0, 1], { ...clamp, easing: Easing.inOut(Easing.exp) });
  const echelle = interpolate(zoom, [0, 1], [1, 3.3]);
  const tx = interpolate(zoom, [0, 1], [0, 220]);
  const ty = interpolate(zoom, [0, 1], [0, 640]);
  const titre = interpolate(frame, [0, 10], [0, 1], { ...clamp, easing: sortie });
  const tuiles = questions.slice(0, 10);
  return (
    <Cadre audio={audio}>
      <AbsoluteFill style={{ backgroundImage: "radial-gradient(rgba(20,20,20,0.06) 2px, transparent 2px)", backgroundSize: "28px 28px" }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 80, textAlign: "center", opacity: titre, transform: `translateY(${interpolate(titre, [0, 1], [-40, 0])}px)` }}>
        <div style={{ display: "inline-block", background: JAUNE, border: `8px solid ${ENCRE}`, boxShadow: `12px 12px 0 ${ENCRE}`, fontWeight: 900, fontSize: 104, padding: "4px 40px", color: ENCRE, letterSpacing: 3, transform: "rotate(-1.5deg)" }}>QUIZ ACTU</div>
        <div style={{ marginTop: 18, fontFamily: SERIF, fontWeight: 900, fontSize: 32, color: ENCRE, letterSpacing: 2 }}>{dateLongue(date)}</div>
        <div style={{ margin: "14px 70px 0", fontWeight: 900, fontSize: 40, color: ENCRE, lineHeight: 1.12, opacity: interpolate(zoom, [0, 0.4], [1, 0], clamp) }}>{accroche}</div>
      </div>
      <div style={{ position: "absolute", left: 540 - (colonnes * T_L + G) / 2, top: 470, transform: `translate(${-tx * (echelle - 1) / 2.3}px, ${-ty * (echelle - 1) / 2.3}px) scale(${echelle})`, transformOrigin: "50% 0%" }}>
        <div style={{ display: "grid", gridTemplateColumns: `repeat(${colonnes}, ${T_L}px)`, gap: G }}>
          {tuiles.map((q, i) => {
            const delai = 6 + Math.floor(i / 2) * 5 + (i % 2) * 2;
            const flip = interpolate(frame, [delai, delai + 12], [0, 180], { ...clamp, easing: Easing.out(Easing.cubic) });
            const face = flip > 90;
            const c = couleurCat(q.categorie, couleurs);
            return (
              <div key={i} style={{ width: T_L, height: T_H, perspective: 900 }}>
                <div style={{ width: "100%", height: "100%", transform: `rotateX(${flip}deg)`, transformStyle: "preserve-3d", position: "relative" }}>
                  <div style={{ position: "absolute", inset: 0, backfaceVisibility: "hidden", background: c, border: `7px solid ${ENCRE}`, borderRadius: 18, boxShadow: `9px 9px 0 ${ENCRE}`, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 900, fontSize: 130, color: "#fff", textShadow: `0 6px 0 ${ENCRE}` }}>{i + 1}</div>
                  <div style={{ position: "absolute", inset: 0, backfaceVisibility: "hidden", transform: "rotateX(180deg)", background: "#fffdf7", border: `7px solid ${ENCRE}`, borderRadius: 18, boxShadow: `9px 9px 0 ${ENCRE}`, overflow: "hidden", display: face ? "block" : "none" }}>
                    {q.image ? <Img src={staticFile(q.image)} style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : null}
                    <div style={{ position: "absolute", left: 12, bottom: 12 }}><Pastille cat={q.categorie} couleurs={couleurs} taille={24} /></div>
                    <div style={{ position: "absolute", right: 12, top: 8, fontWeight: 900, fontSize: 56, color: "#fff", textShadow: `0 4px 0 ${ENCRE}` }}>{i + 1}</div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </Cadre>
  );
};

/* ============================================================================
 * IDÉE 5 — « LE CHRONO » : un gros chronomètre papier. L'anneau se remplit, les catégories du jour jaillissent
 * autour, le titre claque, puis l'aiguille « tape » la fin et le cadran devient la carte de la Q1.
 * ========================================================================== */
export const IntroChrono = ({ date = PROPS_DEMO.date!, accroche = PROPS_DEMO.accroche!, audio, questions = QUESTIONS_DEMO, couleurs }: PropsProposition) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  const cats = Array.from(new Set(questions.map((q) => q.categorie))).slice(0, 6);
  const R = 330, C = 2 * Math.PI * R;
  const prog = interpolate(frame, [4, durationInFrames - 22], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const entreeCadran = spring({ frame, fps, config: { damping: 13, stiffness: 160, mass: 0.9 } });
  const secondes = Math.min(3, Math.floor(prog * 3.999));
  const reste = 3 - secondes;
  const tic = (prog * 3.999) % 1;
  const pulsation = 1 + Math.max(0, 1 - tic * 4) * 0.06;
  const zoom = interpolate(frame, [durationInFrames - 20, durationInFrames - 3], [1, 1.55], { ...clamp, easing: Easing.inOut(Easing.exp) });
  const rouge = prog > 0.66;
  return (
    <Cadre audio={audio}>
      <AbsoluteFill style={{ background: `radial-gradient(circle at 50% 42%, #fff6dd 0%, ${FOND_PAPIER} 55%, #e4d4b0 100%)` }} />
      <AbsoluteFill style={{ backgroundImage: "repeating-conic-gradient(from 0deg at 50% 42%, rgba(255,198,26,0.14) 0deg 8deg, transparent 8deg 16deg)", transform: `rotate(${frame * 0.5}deg) scale(1.6)`, opacity: 0.8 }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 190, textAlign: "center", transform: `scale(${interpolate(entreeCadran, [0, 1], [0.6, 1])})`, opacity: entreeCadran }}>
        <div style={{ display: "inline-block", background: JAUNE, border: `8px solid ${ENCRE}`, boxShadow: `12px 12px 0 ${ENCRE}`, fontWeight: 900, fontSize: 112, padding: "4px 42px", color: ENCRE, letterSpacing: 3 }}>QUIZ ACTU</div>
      </div>
      <AbsoluteFill style={{ transform: `scale(${zoom})`, transformOrigin: "50% 48%" }}>
        {/* Catégories qui jaillissent */}
        {cats.map((c, i) => {
          const a = (-90 + (360 / cats.length) * i + 20) * (Math.PI / 180);
          const s = spring({ frame: Math.max(0, frame - 10 - i * 4), fps, config: { damping: 10, stiffness: 190 } });
          const d = 500;
          return (
            <div key={c} style={{ position: "absolute", left: 540 + Math.cos(a) * d * 0.92 - 110, top: 880 + Math.sin(a) * d * 0.95 - 30, width: 220, textAlign: "center", transform: `scale(${s})`, opacity: s }}>
              <Pastille cat={c} couleurs={couleurs} taille={32} rot={i % 2 ? 5 : -5} />
            </div>
          );
        })}
        {/* Cadran */}
        <div style={{ position: "absolute", left: 540 - 400, top: 880 - 400, width: 800, height: 800, transform: `scale(${interpolate(entreeCadran, [0, 1], [0.5, 1]) * pulsation})` }}>
          <div style={{ position: "absolute", inset: 20, borderRadius: "50%", background: "#fffdf7", border: `12px solid ${ENCRE}`, boxShadow: `18px 18px 0 ${ENCRE}` }} />
          <svg width={800} height={800} viewBox="0 0 800 800" style={{ position: "absolute", inset: 0, transform: "rotate(-90deg)" }}>
            <circle cx={400} cy={400} r={R} fill="none" stroke="#e8dfc9" strokeWidth={34} />
            <circle cx={400} cy={400} r={R} fill="none" stroke={rouge ? ROUGE : "#16a34a"} strokeWidth={34} strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - prog)} />
          </svg>
          <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
            <div style={{ fontWeight: 900, fontSize: 330, lineHeight: 1, color: rouge ? ROUGE : ENCRE }}>{reste}</div>
            <div style={{ fontWeight: 900, fontSize: 40, letterSpacing: 3, color: ENCRE, opacity: 0.7 }}>SECONDES CHRONO</div>
          </div>
        </div>
      </AbsoluteFill>
      <div style={{ position: "absolute", left: 70, right: 70, top: 1380, textAlign: "center", fontWeight: 900, fontSize: 56, lineHeight: 1.12, color: ENCRE, opacity: interpolate(frame, [Math.round(durationInFrames * 0.3), Math.round(durationInFrames * 0.45)], [0, 1], clamp) * interpolate(frame, [durationInFrames - 22, durationInFrames - 10], [1, 0], clamp) }}>
        {accroche}
        <div style={{ marginTop: 22, fontFamily: SERIF, fontSize: 34, letterSpacing: 2, color: "#4a4035" }}>{dateLongue(date)}</div>
      </div>
    </Cadre>
  );
};

export const PROPOSITIONS: { id: string; composant: (p: PropsProposition) => ReactNode; nom: string }[] = [
  { id: "Intro1Rotative", composant: IntroRotative, nom: "La rotative" },
  { id: "Intro2Depeche", composant: IntroDepeche, nom: "La dépêche" },
  { id: "Intro3Liege", composant: IntroLiege, nom: "Le mur de liège" },
  { id: "Intro4Grille", composant: IntroGrille, nom: "La grille des 10" },
  { id: "Intro5Chrono", composant: IntroChrono, nom: "Le chrono" },
];
