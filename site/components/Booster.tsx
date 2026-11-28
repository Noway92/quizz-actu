"use client";

import Link from "next/link";
import { useState } from "react";
import type { CarteScoop, RareteCarte } from "@/lib/profil";

export const LIBELLE_RARETE: Record<RareteCarte, string> = {
  commune: "Commune",
  "peu-commune": "Peu commune",
  rare: "Rare",
  holo: "Holo",
};

type Props = {
  cartes: CarteScoop[];
  couleurs: Record<string, string>;
  dejaOuvert: boolean;
  onOuvert: (cartes: CarteScoop[]) => void;
};

export function Booster({ cartes, couleurs, dejaOuvert, onOuvert }: Props) {
  const [ouvert, setOuvert] = useState(false);
  const [revelees, setRevelees] = useState<number[]>([]);

  if (!cartes.length) return null;

  if (dejaOuvert && !ouvert) {
    return (
      <div className="bloc-secondaire">
        <p className="petit">Booster déjà ouvert pour ce quiz.</p>
        <Link href="/album" className="lien-accent">Voir mon album de cartes</Link>
      </div>
    );
  }

  const ouvrir = () => {
    setOuvert(true);
    onOuvert(cartes);
  };

  const reveler = (i: number) => {
    setRevelees((r) => (r.includes(i) ? r : [...r, i]));
  };

  const toutReveler = () => {
    setRevelees(cartes.map((_, i) => i));
  };

  if (!ouvert) {
    return (
      <div className="booster-zone">
        <button type="button" className="booster-paquet" onClick={ouvrir}>
          <span className="booster-tag">BOOSTER SCOOP</span>
          <span className="booster-titre">
            Ouvrir mon booster ({cartes.length} carte{cartes.length > 1 ? "s" : ""})
          </span>
          <span className="petit">Clique pour déchirer le paquet</span>
        </button>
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
          if (!estRevelee) {
            return (
              <button
                key={c.id}
                type="button"
                className={`carte-scoop dos rarete-${c.rarete}`}
                onClick={() => reveler(i)}
              >
                <span className="dos-embleme">SCOOP</span>
                <span className="petit">Clique pour retourner</span>
              </button>
            );
          }
          return (
            <article
              key={c.id}
              className={`carte-scoop rarete-${c.rarete}`}
              style={{ borderTopColor: couleur }}
            >
              <div className="carte-scoop-haut">
                <span className="badge-cat" style={{ background: couleur }}>{c.categorie}</span>
                <span className={`badge-rarete rarete-${c.rarete}`}>{LIBELLE_RARETE[c.rarete]}</span>
              </div>
              {c.image ? <img src={c.image} alt="" className="carte-scoop-img" /> : null}
              <h3 className="carte-scoop-titre">{c.titre}</h3>
              {c.fait ? <p className="carte-scoop-fait">{c.fait}</p> : null}
            </article>
          );
        })}
      </div>
    </div>
  );
}
