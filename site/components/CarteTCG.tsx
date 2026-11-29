"use client";

import { useState } from "react";
import { EMOJIS_CATEGORIES, NOMS_CATEGORIES } from "@/lib/constantes";
import type { CarteScoop, RareteCarte } from "@/lib/profil";

export const LIBELLE_RARETE: Record<RareteCarte, string> = {
  commune: "Commune",
  "peu-commune": "Peu commune",
  rare: "Rare",
  epique: "Épique",
  holo: "Holo",
};

const SYMBOLE_RARETE: Record<RareteCarte, string> = {
  commune: "●",
  "peu-commune": "◆",
  rare: "★",
  epique: "✦✦",
  holo: "✧",
};

export function numeroEdition(date: string, position: number): string {
  const parties = date.split("-");
  const jjmm = parties.length === 3 ? `${parties[2]}${parties[1]}` : "0000";
  const pos = String(position).padStart(2, "0");
  return `#${jjmm}-${pos}`;
}

function dateCourte(date: string): string {
  const parties = date.split("-");
  if (parties.length !== 3) return date;
  return `${parties[2]}/${parties[1]}/${parties[0].slice(2)}`;
}

type Props = {
  carte: CarteScoop;
  couleurs: Record<string, string>;
  taille?: "normale" | "grande" | "mini";
  cliquable?: boolean;
  onClick?: () => void;
  actionPied?: React.ReactNode;
};

export function CarteTCG({
  carte,
  couleurs,
  taille = "normale",
  cliquable = false,
  onClick,
  actionPied,
}: Props) {
  const [brillance, setBrillance] = useState({ x: 50, y: 50, rx: 0, ry: 0 });
  const couleur = couleurs[carte.categorie] ?? "#2563eb";
  const nomCat = NOMS_CATEGORIES[carte.categorie] ?? carte.categorie;
  const emojiCat = EMOJIS_CATEGORIES[carte.categorie] ?? "📰";
  const estHolo = carte.rarete === "holo";
  const estEpique = carte.rarete === "epique";

  const surMouvement = (e: React.MouseEvent<HTMLElement>) => {
    if (!estHolo && !estEpique) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    setBrillance({
      x: Math.round(nx * 100),
      y: Math.round(ny * 100),
      rx: Math.round((0.5 - ny) * 10 * 10) / 10,
      ry: Math.round((nx - 0.5) * 12 * 10) / 10,
    });
  };

  const surSortie = () => {
    if (estHolo || estEpique) setBrillance({ x: 50, y: 50, rx: 0, ry: 0 });
  };

  const styleCarte = {
    "--cat-couleur": couleur,
    "--hx": `${brillance.x}%`,
    "--hy": `${brillance.y}%`,
    ...(estHolo && (brillance.rx !== 0 || brillance.ry !== 0)
      ? { transform: `perspective(700px) rotateX(${brillance.rx}deg) rotateY(${brillance.ry}deg) translateY(-3px)` }
      : {}),
  } as React.CSSProperties;

  return (
    <article
      className={`tcg-carte tcg-${carte.rarete} tcg-taille-${taille} ${cliquable ? "tcg-cliquable" : ""}`}
      style={styleCarte}
      onClick={onClick}
      onMouseMove={surMouvement}
      onMouseLeave={surSortie}
      role={cliquable ? "button" : undefined}
      tabIndex={cliquable ? 0 : undefined}
      onKeyDown={
        cliquable && onClick
          ? (e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                onClick();
              }
            }
          : undefined
      }
    >
      <div className="tcg-cadre-interne">
        {estHolo ? <span className="tcg-holo-prisme" aria-hidden="true" /> : null}
        {estEpique ? <span className="tcg-epique-eclat" aria-hidden="true" /> : null}

        {/* En-tête : catégorie + rareté */}
        <header className="tcg-entete">
          <span className="tcg-cat-pill" style={{ background: couleur }}>
            <span aria-hidden="true">{emojiCat}</span>
            <span>{nomCat}</span>
          </span>
          <span className={`tcg-rarete-pill tcg-rarete-${carte.rarete}`}>
            <span aria-hidden="true">{SYMBOLE_RARETE[carte.rarete]}</span> {LIBELLE_RARETE[carte.rarete]}
          </span>
        </header>

        {/* Fenêtre d'illustration encadrée */}
        <div className="tcg-visuel">
          {carte.image ? (
            <img src={carte.image} alt="" className="tcg-visuel-img" />
          ) : (
            <div className="tcg-visuel-fallback" style={{ background: `linear-gradient(135deg, ${couleur}24 0%, ${couleur}52 100%)` }}>
              <span className="tcg-visuel-trame" aria-hidden="true" />
              <span className="tcg-visuel-emoji" aria-hidden="true">{emojiCat}</span>
              <span className="tcg-visuel-pigeon" aria-hidden="true">
                <img src="/pigeon.svg" alt="" width={52} height={52} />
              </span>
              <span className="tcg-visuel-etiquette" style={{ background: couleur }}>
                SCOOP {nomCat.toUpperCase()}
              </span>
            </div>
          )}
        </div>

        {/* Cartouche titre */}
        <div className="tcg-titre-cartouche">
          <h3 className="tcg-titre">{carte.titre}</h3>
        </div>

        {/* Zone effet / À retenir */}
        <div className="tcg-effet">
          <span className="tcg-effet-label">À RETENIR</span>
          <p className="tcg-effet-texte">
            {carte.fait || "Retrouve le détail de cette actu dans le quiz du jour."}
          </p>
        </div>

        {/* Pied de carte : numéro d'édition + date + action éventuelle */}
        <footer className="tcg-pied">
          <span className="tcg-edition">
            <strong>{numeroEdition(carte.date, carte.position)}</strong> · {dateCourte(carte.date)}
          </span>
          {actionPied ? (
            <div className="tcg-pied-action">{actionPied}</div>
          ) : (
            <span className="tcg-symbole" title={LIBELLE_RARETE[carte.rarete]}>
              {SYMBOLE_RARETE[carte.rarete]}
            </span>
          )}
        </footer>
      </div>
    </article>
  );
}
