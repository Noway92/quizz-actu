"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { CarteScoop, RareteCarte } from "@/lib/profil";

export const LIBELLE_RARETE: Record<RareteCarte, string> = {
  commune: "Commune",
  "peu-commune": "Peu commune",
  rare: "Rare",
  epique: "Épique",
  holo: "Holo",
};

type Props = {
  cartes: CarteScoop[];
  couleurs: Record<string, string>;
  dejaOuvert: boolean;
  onOuvert: (cartes: CarteScoop[]) => void;
};

type EtapeBooster = "scelle" | "dechirure" | "cartes";

const SEUIL_DECHIRURE = 0.65;

export function Booster({ cartes, couleurs, dejaOuvert, onOuvert }: Props) {
  const [etape, setEtape] = useState<EtapeBooster>("scelle");
  const [progres, setProgres] = useState(0);
  const [glisse, setGlisse] = useState(false);
  const [revelees, setRevelees] = useState<number[]>([]);
  const [holoPos, setHoloPos] = useState<Record<string, { x: number; y: number }>>({});
  const bandeRef = useRef<HTMLDivElement | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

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
    timerRef.current = setTimeout(() => setEtape("cartes"), 650);
  };

  const calculerProgres = (clientX: number) => {
    const el = bandeRef.current;
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0) return 0;
    return Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
  };

  const debutGlisser = (e: React.PointerEvent<HTMLDivElement>) => {
    if (etape !== "scelle") return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setGlisse(true);
    setProgres(calculerProgres(e.clientX));
  };

  const bougerGlisser = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!glisse || etape !== "scelle") return;
    const p = calculerProgres(e.clientX);
    setProgres(p);
    if (p >= SEUIL_DECHIRURE) {
      declencherOuverture();
    }
  };

  const finGlisser = () => {
    if (!glisse || etape !== "scelle") return;
    setGlisse(false);
    if (progres >= SEUIL_DECHIRURE) {
      declencherOuverture();
    } else {
      setProgres(0);
    }
  };

  const reveler = (i: number) => {
    setRevelees((r) => (r.includes(i) ? r : [...r, i]));
  };

  const toutReveler = () => {
    setRevelees(cartes.map((_, i) => i));
  };

  const survolHolo = (id: string, e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const x = Math.round(((e.clientX - rect.left) / rect.width) * 100);
    const y = Math.round(((e.clientY - rect.top) / rect.height) * 100);
    setHoloPos((prev) => ({ ...prev, [id]: { x, y } }));
  };

  if (etape === "scelle" || etape === "dechirure") {
    const dechire = etape === "dechirure";
    return (
      <div className="booster-zone">
        <div className={`booster-enveloppe ${dechire ? "en-dechirure" : ""}`}>
          {dechire ? <div className="booster-flash" aria-hidden="true" /> : null}
          <div
            ref={bandeRef}
            className={`booster-bande ${dechire ? "dechiree" : ""}`}
            onPointerDown={debutGlisser}
            onPointerMove={bougerGlisser}
            onPointerUp={finGlisser}
            onPointerCancel={finGlisser}
            role="button"
            tabIndex={0}
            aria-label="Glisse ou appuie pour déchirer le booster"
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                declencherOuverture();
              }
            }}
          >
            <div className="booster-dechirure-jauge" style={{ width: `${Math.round(progres * 100)}%` }} />
            <span className="booster-bande-texte">
              {dechire ? "CRAC !" : "✂ Glisse ici pour déchirer →"}
            </span>
          </div>
          <button
            type="button"
            className="booster-corps"
            onClick={declencherOuverture}
            disabled={dechire}
          >
            <span className="booster-reflet" aria-hidden="true" />
            <span className="booster-tag">ÉDITION DU JOUR</span>
            <span className="booster-titre">BOOSTER SCOOP</span>
            <span className="booster-compte">
              {cartes.length} carte{cartes.length > 1 ? "s" : ""} à découvrir
            </span>
            <span className="petit">Glisse la bande en haut ou clique sur le paquet</span>
          </button>
        </div>
      </div>
    );
  }

  const toutesRevelees = revelees.length >= cartes.length;

  return (
    <div className="booster-zone">
      <div className="booster-entete">
        <p className="gros">Tes Cartes Scoop du jour</p>
        {!toutesRevelees ? (
          <button type="button" className="bouton-secondaire" onClick={toutReveler}>
            Tout révéler
          </button>
        ) : (
          <Link href="/album" className="lien-accent">Voir mon album</Link>
        )}
      </div>
      <div className="grille-cartes">
        {cartes.map((c, i) => {
          const estRevelee = revelees.includes(i);
          const couleur = couleurs[c.categorie] ?? "#2563eb";
          const pos = holoPos[c.id] ?? { x: 50, y: 50 };
          const styleHolo = c.rarete === "holo"
            ? ({ "--hx": `${pos.x}%`, "--hy": `${pos.y}%` } as React.CSSProperties)
            : undefined;

          return (
            <div
              key={c.id}
              className="carte-3d-scene"
              style={{ animationDelay: `${i * 110}ms` }}
              onMouseMove={c.rarete === "holo" && estRevelee ? (e) => survolHolo(c.id, e) : undefined}
            >
              <div className={`carte-3d-interieur ${estRevelee ? "retournee" : ""}`}>
                <button
                  type="button"
                  className={`carte-3d-face carte-scoop dos rarete-${c.rarete}`}
                  onClick={() => reveler(i)}
                  tabIndex={estRevelee ? -1 : 0}
                >
                  <span className="dos-embleme">SCOOP</span>
                  <span className={`badge-rarete rarete-${c.rarete}`}>
                    {c.rarete === "holo" || c.rarete === "rare" ? "✨ Spéciale" : "Mystère"}
                  </span>
                  <span className="petit">Clique pour retourner</span>
                </button>

                <article
                  className={`carte-3d-face carte-3d-recto carte-scoop rarete-${c.rarete}`}
                  style={{ borderTopColor: couleur, ...styleHolo }}
                >
                  {c.rarete === "holo" ? <span className="holo-brillance" aria-hidden="true" /> : null}
                  <div className="carte-scoop-haut">
                    <span className="badge-cat" style={{ background: couleur }}>{c.categorie}</span>
                    <span className={`badge-rarete rarete-${c.rarete}`}>{LIBELLE_RARETE[c.rarete]}</span>
                  </div>
                  {c.image ? <img src={c.image} alt="" className="carte-scoop-img" /> : null}
                  <h3 className="carte-scoop-titre">{c.titre}</h3>
                  {c.fait ? <p className="carte-scoop-fait">{c.fait}</p> : null}
                </article>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
