import { AbsoluteFill, Audio, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { MARGE_GAUCHE, LARGEUR_UTILE, POLICE } from "../theme";
import { FondCarte } from "./Fond";
import { ENCRE } from "../styles-carte";
import { Mascotte } from "./Mascotte";
import { choisirTenue } from "../tenues";
import type { Accessoire } from "../../config/tenues";
import { RANGS_REDACTION } from "../scenettes";
import { ouvertureBec, type Audio as AudioDonnee } from "../types";

const ACCROCHE_SECOURS = "L'actu du jour en 10 défis chrono !";

const DEBUT_VOIX = 4;

const dateLongue = (iso: string) => {
  const mois = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
  const [a, m, j] = iso.split("-").map(Number);
  return `${j === 1 ? "1er" : j} ${mois[m - 1]} ${a}`;
};

const PASTILLES_CATEGORIES = [
  { nom: "FRANCE", couleur: "#2563eb", x: 90, y: 205, angle: -8, delai: 6 },
  { nom: "MONDE", couleur: "#16a34a", x: 740, y: 195, angle: 7, delai: 10 },
  { nom: "TECH", couleur: "#7c3aed", x: 85, y: 975, angle: 6, delai: 14 },
  { nom: "INSOLITE", couleur: "#ea580c", x: 720, y: 965, angle: -6, delai: 18 },
];

export const Intro = ({
  date,
  audio,
  accroche,
  editionSpeciale = false,
  tenue,
}: {
  date: string;
  couleur?: string;
  audio?: AudioDonnee;
  accroche?: string;
  editionSpeciale?: boolean;
  tenue?: Accessoire[];
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const texteAccroche = accroche?.trim() || ACCROCHE_SECOURS;

  // Impact dès la frame 1 : la Une et l'accroche sont immédiatement lisibles, avec zoom sec + flash papier léger.
  const impact = spring({ frame, fps, config: { damping: 13, stiffness: 220 } });
  const echelleUne = interpolate(impact, [0, 1], [1.14, 1]);
  const flashPapier = interpolate(frame, [0, 7], [0.55, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const rebondPigeon = spring({ frame, fps, config: { damping: 11, stiffness: 165 } });
  const rotationRayons = frame * 0.65;
  const ouverture = audio ? ouvertureBec(audio, DEBUT_VOIX, frame) : undefined;

  return (
    <AbsoluteFill>
      <FondCarte editionSpeciale={editionSpeciale} />
      <div
        style={{
          position: "absolute",
          inset: -200,
          opacity: 0.12,
          background: "repeating-conic-gradient(from 0deg, #ffc61a 0deg 15deg, transparent 15deg 30deg)",
          transform: `rotate(${rotationRayons}deg)`,
          pointerEvents: "none",
        }}
      />

      {editionSpeciale ? (
        <div
          style={{
            position: "absolute",
            top: 96,
            left: MARGE_GAUCHE,
            width: LARGEUR_UTILE,
            background: "#dc2626",
            color: "#ffffff",
            border: `5px solid ${ENCRE}`,
            boxShadow: `8px 8px 0 ${ENCRE}`,
            borderRadius: 14,
            padding: "12px 20px",
            textAlign: "center",
            fontFamily: POLICE,
            fontWeight: 900,
            fontSize: 34,
            letterSpacing: 2.2,
            zIndex: 4,
          }}
        >
          ● FLASH INFO · ÉDITION SPÉCIALE
        </div>
      ) : null}

      {PASTILLES_CATEGORIES.map((p) => {
        const pop = spring({ frame: Math.max(0, frame - p.delai), fps, config: { damping: 10, stiffness: 190 } });
        return (
          <div
            key={p.nom}
            style={{
              position: "absolute",
              left: p.x,
              top: p.y,
              transform: `rotate(${p.angle}deg) scale(${pop})`,
              opacity: pop,
              background: p.couleur,
              color: "#fff",
              fontFamily: POLICE,
              fontWeight: 900,
              fontSize: 32,
              padding: "9px 20px",
              borderRadius: 12,
              border: `5px solid ${ENCRE}`,
              boxShadow: `7px 7px 0 ${ENCRE}`,
              zIndex: 2,
            }}
          >
            {p.nom}
          </div>
        );
      })}

      {/* Une de journal « QUIZ ACTU » lisible dès frame 0 */}
      <div
        style={{
          position: "absolute",
          top: 295,
          left: MARGE_GAUCHE,
          width: LARGEUR_UTILE,
          transform: `scale(${echelleUne}) rotate(-1.4deg)`,
          background: "#fffdf7",
          border: `7px solid ${ENCRE}`,
          borderRadius: 28,
          boxShadow: `16px 16px 0 ${ENCRE}`,
          padding: "34px 36px 38px",
          textAlign: "center",
          fontFamily: POLICE,
          zIndex: 3,
        }}
      >
        <div
          style={{
            display: "inline-block",
            background: editionSpeciale ? "#dc2626" : "#ffc61a",
            border: `6px solid ${ENCRE}`,
            boxShadow: `8px 8px 0 ${ENCRE}`,
            padding: "10px 36px",
            fontSize: 108,
            fontWeight: 900,
            color: editionSpeciale ? "#ffffff" : ENCRE,
            lineHeight: 1,
            letterSpacing: 2,
          }}
        >
          QUIZ ACTU
        </div>

        <div
          style={{
            marginTop: 24,
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            gap: 16,
            borderTop: `4px solid ${ENCRE}`,
            borderBottom: `4px solid ${ENCRE}`,
            padding: "11px 0",
            fontSize: 38,
            fontWeight: 800,
            color: ENCRE,
          }}
        >
          <span style={{ color: "#e8374b", fontWeight: 900 }}>ÉDITION DU</span>
          <span>{dateLongue(date).toUpperCase()}</span>
        </div>

        {/* Accroche dynamique quotidienne immédiatement lisible (sans son) */}
        <div
          style={{
            marginTop: 26,
            background: "#fff49c",
            border: `5px solid ${ENCRE}`,
            borderRadius: 16,
            padding: "20px 26px",
            boxShadow: `7px 7px 0 ${ENCRE}`,
            transform: "rotate(0.8deg)",
          }}
        >
          <div style={{ fontSize: texteAccroche.length > 42 ? 44 : 52, fontWeight: 900, color: ENCRE, lineHeight: 1.12 }}>
            {texteAccroche}
          </div>
          <div style={{ fontSize: 30, fontWeight: 800, color: "#b91c1c", marginTop: 10, letterSpacing: 1 }}>
            10 QUESTIONS · 3 SECONDES CHRONO
          </div>
        </div>
      </div>

      {/* Pigeon bien grand en bas de l'intro, au-dessus de la zone sûre TikTok */}
      <div
        style={{
          position: "absolute",
          left: MARGE_GAUCHE + 230,
          top: interpolate(rebondPigeon, [0, 1], [1340, 1085]),
          zIndex: 4,
        }}
      >
        <Mascotte
          x={0}
          y={0}
          taille={410}
          etat={frame < 16 ? "salut" : ouverture && ouverture > 0.15 ? "parle" : "content"}
          ouverture={ouverture}
          tenue={tenue ?? choisirTenue(date)}
        />
      </div>

      {/* Flash papier léger à l'impact frame 0..7 */}
      {flashPapier > 0 ? (
        <AbsoluteFill style={{ background: "#fffdf7", opacity: flashPapier, pointerEvents: "none", zIndex: 10 }} />
      ) : null}

      {/* Son d'impact tampon discret dès l'ouverture */}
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

export const Outro = ({
  date,
  audio,
  editionSpeciale = false,
  tenue,
}: {
  date: string;
  couleur: string;
  audio: AudioDonnee;
  editionSpeciale?: boolean;
  tenue?: Accessoire[];
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const entreeCarte = spring({ frame, fps, config: { damping: 13, stiffness: 160 } });
  const entreeBandeau = spring({ frame: Math.max(0, frame - 42), fps, config: { damping: 12, stiffness: 150 } });
  const ouverture = ouvertureBec(audio, DEBUT_VOIX, frame);

  return (
    <AbsoluteFill>
      <FondCarte editionSpeciale={editionSpeciale} />

      {/* Carte animée « Bulletin de la rédaction » avec 4 rangs tamponnés un par un */}
      <div
        style={{
          position: "absolute",
          top: 135,
          left: MARGE_GAUCHE,
          width: LARGEUR_UTILE,
          boxSizing: "border-box",
          background: "#fffdf7",
          border: `7px solid ${ENCRE}`,
          borderRadius: 30,
          boxShadow: `16px 16px 0 ${ENCRE}`,
          padding: "30px 34px 32px",
          fontFamily: POLICE,
          transform: `translateY(${interpolate(entreeCarte, [0, 1], [-80, 0])}px) scale(${interpolate(entreeCarte, [0, 1], [0.92, 1])}) rotate(-0.8deg)`,
          opacity: entreeCarte,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: `5px solid ${ENCRE}`, paddingBottom: 16 }}>
          <div>
            <div style={{ fontSize: 24, fontWeight: 900, color: "#e8374b", letterSpacing: 1.8 }}>BULLETIN DE LA RÉDACTION</div>
            <div style={{ fontSize: 64, fontWeight: 900, color: ENCRE, lineHeight: 1.05, marginTop: 4 }}>TON RANG DU JOUR</div>
          </div>
          <div
            style={{
              background: "#ffc61a",
              border: `4px solid ${ENCRE}`,
              borderRadius: 14,
              padding: "10px 16px",
              fontSize: 26,
              fontWeight: 900,
              color: ENCRE,
              transform: "rotate(4deg)",
            }}
          >
            / 10
          </div>
        </div>

        <div style={{ marginTop: 22, display: "flex", flexDirection: "column", gap: 16 }}>
          {RANGS_REDACTION.map((rang, i) => {
            const delai = 8 + i * 10;
            const tampon = spring({ frame: Math.max(0, frame - delai), fps, config: { damping: 10, stiffness: 210 } });
            const visible = frame >= delai;
            const echelleTampon = visible ? interpolate(tampon, [0, 1], [1.28, 1]) : 0.8;
            const rotTampon = visible ? interpolate(tampon, [0, 1], [i % 2 === 0 ? -6 : 6, i % 2 === 0 ? -0.6 : 0.6]) : 0;
            return (
              <div
                key={rang.titre}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  background: i === 3 ? "#fef3c7" : "#f8f4e8",
                  border: `4px solid ${ENCRE}`,
                  borderRadius: 18,
                  padding: "16px 24px",
                  boxShadow: `6px 6px 0 ${ENCRE}`,
                  opacity: visible ? Math.min(1, tampon * 1.6) : 0,
                  transform: `scale(${echelleTampon}) rotate(${rotTampon}deg)`,
                }}
              >
                <span
                  style={{
                    background: rang.couleur,
                    color: "#ffffff",
                    border: `3px solid ${ENCRE}`,
                    borderRadius: 12,
                    padding: "8px 18px",
                    fontSize: 34,
                    fontWeight: 900,
                    minWidth: 148,
                    textAlign: "center",
                  }}
                >
                  {rang.score}
                </span>
                <span style={{ fontSize: 42, fontWeight: 900, color: ENCRE, flex: 1, marginLeft: 24 }}>{rang.titre}</span>
                {i === 3 ? (
                  <span style={{ fontSize: 28, fontWeight: 900, color: "#b91c1c", border: "3px solid #b91c1c", borderRadius: 10, padding: "4px 12px", transform: "rotate(-4deg)" }}>
                    LA UNE !
                  </span>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>

      {/* Pigeon bien visible en bas à gauche (au-dessus de la zone sûre TikTok) */}
      <Mascotte
        x={MARGE_GAUCHE - 18}
        y={1090}
        taille={380}
        etat={ouverture && ouverture > 0.15 ? "parle" : "salut"}
        ouverture={ouverture}
        tenue={tenue ?? choisirTenue(date)}
      />

      {/* Bandeau rendez-vous & site respectant la zone sûre basse TikTok (bas <= 1500) */}
      <div
        style={{
          position: "absolute",
          left: 390,
          top: 1125,
          width: 560,
          background: "#fff49c",
          border: `5px solid ${ENCRE}`,
          borderRadius: 22,
          boxShadow: `10px 10px 0 ${ENCRE}`,
          padding: "24px 28px",
          fontFamily: POLICE,
          transform: `translateY(${interpolate(entreeBandeau, [0, 1], [40, 0])}px) rotate(1.2deg)`,
          opacity: entreeBandeau,
        }}
      >
        <div style={{ fontSize: 38, fontWeight: 900, color: "#b91c1c", lineHeight: 1.15 }}>
          Commente ton rang !
        </div>
        <div style={{ fontSize: 32, fontWeight: 800, color: ENCRE, marginTop: 14, lineHeight: 1.25 }}>
          Rendez-vous demain à 8h
        </div>
        <div
          style={{
            marginTop: 14,
            display: "inline-block",
            background: ENCRE,
            color: "#ffffff",
            fontSize: 26,
            fontWeight: 800,
            padding: "8px 16px",
            borderRadius: 10,
          }}
        >
          Rejoue sur le site (lien en bio)
        </div>
      </div>

      {/* Son tampon discret à l'apparition de chaque rang */}
      {RANGS_REDACTION.map((_, i) => (
        <Sequence key={i} from={8 + i * 10} durationInFrames={15} layout="none">
          <Audio src={staticFile("sons/tic.wav")} volume={0.22} />
        </Sequence>
      ))}

      <Sequence from={DEBUT_VOIX} layout="none">
        <Audio src={staticFile(audio.fichier)} />
      </Sequence>
    </AbsoluteFill>
  );
};
