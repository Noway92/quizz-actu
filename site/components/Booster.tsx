"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { CarteTCG, LIBELLE_RARETE } from "@/components/CarteTCG";
import type { CarteScoop } from "@/lib/profil";

export { LIBELLE_RARETE };

type Props = {
  cartes: CarteScoop[];
  couleurs: Record<string, string>;
  dejaOuvert: boolean;
  onOuvert: (cartes: CarteScoop[]) => void;
};

type EtapeBooster = "scelle" | "dechirure" | "cartes";

const SEUIL_DECHIRURE = 0.62;
const HAUT_PAQUET = 312;
const Y_DECHIRURE = 36;

function dents(yHaut: number, amplitude: number, pas: number, sens: "droite" | "gauche"): string {
  const n = Math.round(200 / pas);
  const points: string[] = [];
  for (let i = 0; i <= n; i++) {
    const x = sens === "droite" ? i * pas : 200 - i * pas;
    points.push(`L${x} ${yHaut + (i % 2 === 0 ? 0 : amplitude)}`);
  }
  return points.join(" ");
}

const CHEMIN_LANIERE = `M0 ${Y_DECHIRURE + 3} ${dents(0, 5, 5, "droite")} L200 ${Y_DECHIRURE + 3} ${dents(Y_DECHIRURE, 3, 10, "gauche")} Z`;
const CHEMIN_CORPS = `M0 ${Y_DECHIRURE} ${dents(Y_DECHIRURE, 3, 10, "droite")} L200 ${HAUT_PAQUET - 5} ${dents(HAUT_PAQUET - 5, 5, 5, "gauche")} Z`;

const RAYONS = Array.from({ length: 12 }, (_, k) => {
  const a1 = ((k * 30 - 7) * Math.PI) / 180;
  const a2 = ((k * 30 + 7) * Math.PI) / 180;
  const [cx, cy, r] = [100, 176, 150];
  return `M${cx} ${cy} L${cx + Math.cos(a1) * r} ${cy + Math.sin(a1) * r} L${cx + Math.cos(a2) * r} ${cy + Math.sin(a2) * r} Z`;
});

const CRANS = Array.from({ length: 24 }, (_, i) => 6 + i * 8);

function dateCourte(date: string): string {
  const p = date.split("-");
  if (p.length !== 3) return date;
  const mois = ["JAN", "FÉV", "MAR", "AVR", "MAI", "JUN", "JUL", "AOÛ", "SEP", "OCT", "NOV", "DÉC"];
  return `${Number(p[2])} ${mois[Number(p[1]) - 1] ?? p[1]} ${p[0]}`;
}

function Paquet({
  nbCartes,
  date,
  progres,
  dechire,
}: {
  nbCartes: number;
  date: string;
  progres: number;
  dechire: boolean;
}) {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox={`0 0 200 ${HAUT_PAQUET}`} className="pack-svg" aria-hidden="true">
      <defs>
        <linearGradient id={`foil-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3b4fc4" />
          <stop offset="0.45" stopColor="#1f2a74" />
          <stop offset="1" stopColor="#0e1a3d" />
        </linearGradient>
        <linearGradient id={`arc-${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fde047" stopOpacity="0" />
          <stop offset="0.35" stopColor="#38bdf8" stopOpacity="0.28" />
          <stop offset="0.65" stopColor="#f472b6" stopOpacity="0.28" />
          <stop offset="1" stopColor="#4ade80" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={`reflet-${id}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0.55" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <clipPath id={`corps-${id}`}>
          <path d={CHEMIN_CORPS} />
        </clipPath>
        <clipPath id={`laniere-${id}`}>
          <path d={CHEMIN_LANIERE} />
        </clipPath>
      </defs>

      <g className={dechire ? "pack-corps-sortie" : undefined}>
        <path d={CHEMIN_CORPS} fill={`url(#foil-${id})`} stroke="#141414" strokeWidth="4" strokeLinejoin="round" />
        <g clipPath={`url(#corps-${id})`}>
          <g fill="rgba(255,198,26,0.16)">
            {RAYONS.map((d, i) => (
              <path key={i} d={d} />
            ))}
          </g>
          <circle cx="100" cy="176" r="70" fill="rgba(255,198,26,0.22)" />
          <rect x="0" y="0" width="200" height={HAUT_PAQUET} fill={`url(#arc-${id})`} />

          {CRANS.map((x) => (
            <g key={x} stroke="rgba(255,255,255,0.16)" strokeWidth="1.6">
              <line x1={x} y1={Y_DECHIRURE + 8} x2={x} y2={Y_DECHIRURE + 14} />
              <line x1={x} y1={HAUT_PAQUET - 28} x2={x} y2={HAUT_PAQUET - 10} />
            </g>
          ))}

          <rect x="9" y={Y_DECHIRURE + 18} width="182" height={HAUT_PAQUET - Y_DECHIRURE - 50} rx="10" fill="none" stroke="#ffc61a" strokeWidth="2" strokeDasharray="1 5" strokeLinecap="round" />

          <g transform="translate(100 74)">
            <rect x="-54" y="-14" width="108" height="20" rx="4" fill="#ffc61a" stroke="#141414" strokeWidth="2.5" />
            <text x="0" y="1" textAnchor="middle" fontSize="12.5" fontWeight="900" fill="#141414" letterSpacing="2.2">
              QUIZ ACTU
            </text>
          </g>
          <text
            x="100"
            y="122"
            textAnchor="middle"
            fontSize="50"
            fontWeight="900"
            fill="#ffc61a"
            stroke="#141414"
            strokeWidth="6"
            paintOrder="stroke"
            strokeLinejoin="round"
            letterSpacing="1"
          >
            SCOOP
          </text>
          <image href="/pigeon.svg" x="44" y="124" width="112" height="112" />

          <g transform="translate(100 262)">
            <rect x="-52" y="-15" width="104" height="22" rx="11" fill="#fff" stroke="#141414" strokeWidth="2.5" />
            <text x="0" y="1" textAnchor="middle" fontSize="11.5" fontWeight="900" fill="#141414">
              {nbCartes} CARTE{nbCartes > 1 ? "S" : ""} TCG
            </text>
          </g>
          <text x="100" y="286" textAnchor="middle" fontSize="9" fontWeight="800" fill="rgba(255,255,255,0.85)" letterSpacing="1.4">
            ÉDITION DU {dateCourte(date)}
          </text>

          {!dechire ? (
            <g>
              <line x1="0" y1={Y_DECHIRURE + 1.5} x2="200" y2={Y_DECHIRURE + 1.5} stroke="#fff" strokeWidth="1.6" strokeDasharray="4 4" opacity="0.75" className="pack-pointilles" />
              <text x="9" y={Y_DECHIRURE + 5} fontSize="11" fill="#fff">✂</text>
            </g>
          ) : null}

          <rect className="pack-reflet" x="-90" y="-20" width="70" height={HAUT_PAQUET + 40} fill={`url(#reflet-${id})`} />
        </g>
      </g>

      <g className={dechire ? "pack-laniere-envolee" : undefined}>
        <g transform={`rotate(${-progres * 16} 0 ${Y_DECHIRURE}) translate(0 ${-progres * 5})`}>
          <path d={CHEMIN_LANIERE} fill={`url(#foil-${id})`} stroke="#141414" strokeWidth="4" strokeLinejoin="round" />
          <g clipPath={`url(#laniere-${id})`}>
            {CRANS.map((x) => (
              <line key={x} x1={x} y1="8" x2={x} y2="30" stroke="rgba(255,255,255,0.22)" strokeWidth="1.8" />
            ))}
            <rect className="pack-reflet pack-reflet-laniere" x="-90" y="-5" width="60" height="50" fill={`url(#reflet-${id})`} />
          </g>
        </g>
      </g>
    </svg>
  );
}

export function Booster({ cartes, couleurs, dejaOuvert, onOuvert }: Props) {
  const [etape, setEtape] = useState<EtapeBooster>("scelle");
  const [progres, setProgres] = useState(0);
  const [glisse, setGlisse] = useState(false);
  const [inclinaison, setInclinaison] = useState<[number, number]>([0, 0]);
  const [revelees, setRevelees] = useState<number[]>([]);
  const [zoom, setZoom] = useState<CarteScoop | null>(null);
  const zoneRef = useRef<HTMLDivElement | null>(null);
  const departX = useRef(0);
  const aBouge = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!zoom) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setZoom(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [zoom]);

  if (!cartes.length) return null;

  if (dejaOuvert && etape === "scelle") {
    return (
      <div className="bloc-secondaire">
        <p className="petit">Booster déjà ouvert pour ce quiz.</p>
        <Link href="/album" className="lien-accent">Voir mon album de cartes</Link>
      </div>
    );
  }

  const declencherOuverture = () => {
    if (etape !== "scelle") return;
    setProgres(1);
    setGlisse(false);
    setEtape("dechirure");
    onOuvert(cartes);
    timerRef.current = setTimeout(() => setEtape("cartes"), 750);
  };

  const calculerProgres = (clientX: number) => {
    const el = zoneRef.current;
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return 0;
    return Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
  };

  const debutGlisser = (e: React.PointerEvent<HTMLDivElement>) => {
    if (etape !== "scelle") return;
    e.currentTarget.setPointerCapture(e.pointerId);
    departX.current = e.clientX;
    aBouge.current = false;
    setGlisse(true);
    setProgres(0);
  };

  const bougerGlisser = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!glisse || etape !== "scelle") return;
    if (Math.abs(e.clientX - departX.current) > 6) aBouge.current = true;
    const p = calculerProgres(e.clientX);
    setProgres(p);
    if (p >= SEUIL_DECHIRURE) declencherOuverture();
  };

  const finGlisser = () => {
    if (!glisse || etape !== "scelle") return;
    setGlisse(false);
    if (!aBouge.current || progres >= SEUIL_DECHIRURE) {
      declencherOuverture();
    } else {
      setProgres(0);
    }
  };

  const inclinerPaquet = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" || etape !== "scelle") return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setInclinaison([Math.round(-ny * 16 * 10) / 10, Math.round(nx * 20 * 10) / 10]);
  };

  const toutReveler = () => setRevelees(cartes.map((_, i) => i));

  const toucherCarte = (i: number) => {
    if (revelees.includes(i)) setZoom(cartes[i]);
    else setRevelees((r) => [...r, i]);
  };

  if (etape === "scelle" || etape === "dechirure") {
    const dechire = etape === "dechirure";
    const [rx, ry] = inclinaison;
    return (
      <div className="booster-zone">
        <div className="pack-scene">
          <div className={`pack-flotte ${dechire ? "pack-ouvre" : ""}`}>
            <div
              className="pack-incline"
              style={{ transform: `perspective(760px) rotateX(${rx}deg) rotateY(${ry}deg)` }}
              onPointerMove={inclinerPaquet}
              onPointerLeave={() => setInclinaison([0, 0])}
            >
              {dechire ? <div className="pack-flash" aria-hidden="true" /> : null}
              <Paquet nbCartes={cartes.length} date={cartes[0].date} progres={progres} dechire={dechire} />
              <div
                ref={zoneRef}
                className="pack-zone-dechirure"
                onPointerDown={debutGlisser}
                onPointerMove={bougerGlisser}
                onPointerUp={finGlisser}
                onPointerCancel={finGlisser}
                role="button"
                tabIndex={0}
                aria-label="Ouvrir le booster : glisse le long du haut du paquet ou appuie dessus"
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    declencherOuverture();
                  }
                }}
              />
              <button
                type="button"
                className="pack-zone-corps"
                onClick={declencherOuverture}
                disabled={dechire}
                tabIndex={-1}
                aria-hidden="true"
              />
            </div>
          </div>
          <p className="pack-indice">{dechire ? "CRAC !" : "Glisse le long du haut du paquet pour le déchirer"}</p>
        </div>
      </div>
    );
  }

  const toutesRevelees = revelees.length >= cartes.length;

  return (
    <div className="booster-zone">
      <div className="booster-entete">
        <p className="gros" style={{ margin: 0 }}>Tes cartes ({cartes.length})</p>
        {!toutesRevelees ? (
          <button type="button" className="bouton-secondaire" onClick={toutReveler}>
            Tout retourner
          </button>
        ) : (
          <Link href="/album" className="lien-accent">Voir mon album →</Link>
        )}
      </div>

      <div className="booster-rangee">
        {cartes.map((c, i) => {
          const estRevelee = revelees.includes(i);
          const speciale = c.rarete === "rare" || c.rarete === "epique" || c.rarete === "holo";
          return (
            <div
              key={c.id}
              role="button"
              tabIndex={0}
              className={`carte-3d-scene carte-mini ${estRevelee && speciale ? `revelee-${c.rarete}` : ""}`}
              style={{ animationDelay: `${i * 110}ms` }}
              onClick={() => toucherCarte(i)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  toucherCarte(i);
                }
              }}
              aria-label={estRevelee ? `Agrandir la carte ${c.titre}` : `Retourner la carte ${i + 1}`}
            >
              <div className={`carte-3d-interieur ${estRevelee ? "retournee" : ""}`}>
                <div className={`carte-3d-face tcg-dos tcg-dos-${c.rarete}`}>
                  <div className="tcg-dos-cadre">
                    <span className="dos-embleme">SCOOP</span>
                    {speciale ? <span className="dos-etincelle" aria-hidden="true">✨</span> : null}
                  </div>
                </div>
                <div className="carte-3d-face carte-3d-recto">
                  <CarteTCG carte={c} couleurs={couleurs} taille="mini" />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <p className="petit booster-aide">
        {toutesRevelees ? "Touche une carte pour l'agrandir." : "Touche une carte pour la retourner."}
      </p>

      {zoom ? (
        <div
          className="modale-fond"
          role="dialog"
          aria-modal="true"
          aria-label={`Carte ${zoom.titre}`}
          onClick={() => setZoom(null)}
        >
          <div className="modale-contenu" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="modale-fermer" onClick={() => setZoom(null)} aria-label="Fermer">
              ✕
            </button>
            <div className="modale-carte-wrap">
              <CarteTCG carte={zoom} couleurs={couleurs} taille="grande" />
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
