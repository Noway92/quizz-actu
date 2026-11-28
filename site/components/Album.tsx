"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { LIBELLE_RARETE } from "@/components/Booster";
import { MAX_CARTES_DECK } from "@/lib/defi";
import {
  basculerCarteDeck,
  chargerProfilLocal,
  PROFIL_VIDE,
  sauvegarderProfilLocal,
  type CarteScoop,
  type ProfilJoueur,
  type RareteCarte,
} from "@/lib/profil";
import { dateLongue } from "@/lib/score";

const RARETES: RareteCarte[] = ["holo", "epique", "rare", "peu-commune", "commune"];

export function Album({ couleurs }: { couleurs: Record<string, string> }) {
  const [profil, setProfil] = useState<ProfilJoueur>(PROFIL_VIDE);
  const [filtreCategorie, setFiltreCategorie] = useState<string>("toutes");
  const [filtreRarete, setFiltreRarete] = useState<string>("toutes");
  const [selection, setSelection] = useState<CarteScoop | null>(null);

  useEffect(() => {
    setProfil(chargerProfilLocal());
  }, []);

  const categories = useMemo(
    () => Array.from(new Set(profil.cartes.map((c) => c.categorie))).sort(),
    [profil.cartes],
  );

  const cartesFiltrees = useMemo(
    () =>
      profil.cartes
        .filter((c) => (filtreCategorie === "toutes" ? true : c.categorie === filtreCategorie))
        .filter((c) => (filtreRarete === "toutes" ? true : c.rarete === filtreRarete))
        .sort((a, b) => b.date.localeCompare(a.date) || b.position - a.position),
    [profil.cartes, filtreCategorie, filtreRarete],
  );

  const compteurs = useMemo(() => {
    const c: Record<RareteCarte, number> = { commune: 0, "peu-commune": 0, rare: 0, epique: 0, holo: 0 };
    for (const carte of profil.cartes) c[carte.rarete] += 1;
    return c;
  }, [profil.cartes]);

  const basculerFavoriDeck = (id: string) => {
    const maj = basculerCarteDeck(profil, id, MAX_CARTES_DECK);
    sauvegarderProfilLocal(maj);
    setProfil(maj);
  };

  const ajouterCartesDev = () => {
    const raretes: RareteCarte[] = ["commune", "peu-commune", "rare", "epique", "holo"];
    const cats = ["france", "monde", "sport", "tech", "culture", "insolite", "economie"];
    const nouvelles: CarteScoop[] = Array.from({ length: 15 }, (_, i) => {
      const date = i < 10 ? "2026-11-28" : "2026-11-27";
      const position = (i % 10) + 1;
      const rarete = raretes[i % raretes.length];
      return {
        id: `${date}-q${position}`,
        date,
        position,
        categorie: cats[i % cats.length],
        titre: `Question test #${i + 1} (${LIBELLE_RARETE[rarete]})`,
        fait: `Explication de test pour la carte ${i + 1}.`,
        image: null,
        sourceUrl: null,
        rarete,
        obtenueLe: date,
      };
    });
    const parId = new Map([...profil.cartes, ...nouvelles].map((c) => [c.id, c]));
    const maj: ProfilJoueur = { ...profil, cartes: Array.from(parId.values()) };
    sauvegarderProfilLocal(maj);
    setProfil(maj);
  };

  if (!profil.cartes.length) {
    return (
      <section className="carte centre">
        <p className="gros">Ton album est encore vide !</p>
        <p className="petit">Termine le quiz du jour (ou une archive) pour ouvrir ton premier Booster Scoop.</p>
        <div className="actions-fin">
          <Link href="/" className="bouton">Jouer au quiz du jour</Link>
          {process.env.NODE_ENV !== "production" ? (
            <button type="button" className="bouton-secondaire" onClick={ajouterCartesDev}>
              + 15 cartes test (dev)
            </button>
          ) : null}
        </div>
      </section>
    );
  }

  return (
    <div className="pile">
      <section className="carte">
        <div className="stats-grille">
          {RARETES.map((r) => (
            <button
              key={r}
              type="button"
              className={`stat-boite cliquable ${filtreRarete === r ? "actif" : ""}`}
              onClick={() => setFiltreRarete((actuel) => (actuel === r ? "toutes" : r))}
            >
              <strong>{compteurs[r]}</strong>
              <span className={`badge-rarete rarete-${r}`}>{LIBELLE_RARETE[r]}</span>
            </button>
          ))}
        </div>

        <div className="filtres-ligne">
          <button
            type="button"
            className={`puce ${filtreCategorie === "toutes" ? "actif" : ""}`}
            onClick={() => setFiltreCategorie("toutes")}
          >
            Toutes ({profil.cartes.length})
          </button>
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`puce ${filtreCategorie === cat ? "actif" : ""}`}
              onClick={() => setFiltreCategorie(cat)}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="actions-fin" style={{ marginTop: "0.75rem" }}>
          <Link href="/deck" className="bouton">
            Mon Deck ({profil.deckIds.length}/{MAX_CARTES_DECK})
          </Link>
          {process.env.NODE_ENV !== "production" ? (
            <button type="button" className="bouton-secondaire" onClick={ajouterCartesDev}>
              + 15 cartes test (dev)
            </button>
          ) : null}
        </div>
      </section>

      {selection ? (
        <section className="carte" style={{ borderTopColor: couleurs[selection.categorie] ?? "#2563eb" }}>
          <div className="carte-scoop-haut">
            <span className="badge-cat" style={{ background: couleurs[selection.categorie] ?? "#2563eb" }}>
              {selection.categorie}
            </span>
            <span className={`badge-rarete rarete-${selection.rarete}`}>{LIBELLE_RARETE[selection.rarete]}</span>
          </div>
          <p className="petit">Quiz du {dateLongue(selection.date)} · Question {selection.position}</p>
          {selection.image ? <img src={selection.image} alt="" className="image" /> : null}
          <h2>{selection.titre}</h2>
          <p>{selection.fait}</p>
          <div className="actions-fin">
            <button
              type="button"
              className="bouton"
              onClick={() => basculerFavoriDeck(selection.id)}
            >
              {profil.deckIds.includes(selection.id) ? "★ Retirer du deck" : "☆ Ajouter au deck"}
            </button>
            {selection.sourceUrl ? (
              <a href={selection.sourceUrl} target="_blank" rel="noopener noreferrer" className="lien-accent">
                Lire l&apos;article source
              </a>
            ) : null}
            <button type="button" className="bouton-secondaire" onClick={() => setSelection(null)}>
              Fermer
            </button>
          </div>
        </section>
      ) : null}

      <div className="grille-cartes">
        {cartesFiltrees.map((c) => {
          const couleur = couleurs[c.categorie] ?? "#2563eb";
          const dansDeck = profil.deckIds.includes(c.id);
          return (
            <div
              key={c.id}
              className={`carte-scoop cliquable rarete-${c.rarete}`}
              style={{ borderTopColor: couleur }}
              onClick={() => setSelection(c)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setSelection(c);
                }
              }}
            >
              <div className="carte-scoop-haut">
                <span className="badge-cat" style={{ background: couleur }}>{c.categorie}</span>
                <span className={`badge-rarete rarete-${c.rarete}`}>{LIBELLE_RARETE[c.rarete]}</span>
              </div>
              {c.image ? <img src={c.image} alt="" className="carte-scoop-img" /> : null}
              <h3 className="carte-scoop-titre">{c.titre}</h3>
              <div className="carte-scoop-haut" style={{ marginTop: "auto" }}>
                <span className="petit">{dateLongue(c.date)}</span>
                <button
                  type="button"
                  className={`puce ${dansDeck ? "actif" : ""}`}
                  title={dansDeck ? "Retirer du deck" : "Ajouter au deck"}
                  onClick={(e) => {
                    e.stopPropagation();
                    basculerFavoriDeck(c.id);
                  }}
                >
                  {dansDeck ? "★ Deck" : "☆ Deck"}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
