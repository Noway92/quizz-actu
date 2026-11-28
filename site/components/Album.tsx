"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { LIBELLE_RARETE } from "@/components/Booster";
import { chargerProfilLocal, PROFIL_VIDE, type CarteScoop, type ProfilJoueur, type RareteCarte } from "@/lib/profil";
import { dateLongue } from "@/lib/score";

const RARETES: RareteCarte[] = ["holo", "rare", "peu-commune", "commune"];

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
    const c: Record<RareteCarte, number> = { commune: 0, "peu-commune": 0, rare: 0, holo: 0 };
    for (const carte of profil.cartes) c[carte.rarete] += 1;
    return c;
  }, [profil.cartes]);

  if (!profil.cartes.length) {
    return (
      <section className="carte centre">
        <p className="gros">Ton album est encore vide !</p>
        <p className="petit">Termine le quiz du jour (ou une archive) pour ouvrir ton premier Booster Scoop.</p>
        <Link href="/" className="bouton">Jouer au quiz du jour</Link>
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
          return (
            <button
              key={c.id}
              type="button"
              className={`carte-scoop cliquable rarete-${c.rarete}`}
              style={{ borderTopColor: couleur }}
              onClick={() => setSelection(c)}
            >
              <div className="carte-scoop-haut">
                <span className="badge-cat" style={{ background: couleur }}>{c.categorie}</span>
                <span className={`badge-rarete rarete-${c.rarete}`}>{LIBELLE_RARETE[c.rarete]}</span>
              </div>
              {c.image ? <img src={c.image} alt="" className="carte-scoop-img" /> : null}
              <h3 className="carte-scoop-titre">{c.titre}</h3>
              <span className="petit">{dateLongue(c.date)}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
