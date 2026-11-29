"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { CarteTCG, LIBELLE_RARETE, numeroEdition } from "@/components/CarteTCG";
import { EMOJIS_CATEGORIES, NOMS_CATEGORIES } from "@/lib/constantes";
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

  useEffect(() => {
    if (!selection) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelection(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selection]);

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
    const raretes: RareteCarte[] = ["holo", "epique", "rare", "peu-commune", "commune"];
    const exemples: { cat: string; titre: string; fait: string }[] = [
      { cat: "tech", titre: "Qui a créé l'outil d'intelligence artificielle ChatGPT ?", fait: "OpenAI est l'entreprise créatrice de l'outil d'intelligence artificielle ChatGPT." },
      { cat: "economie", titre: "Combien de trimestres le PIB français a-t-il reculé selon l'Insee ?", fait: "Le PIB de la France a reculé sur les trois premiers trimestres de l'année." },
      { cat: "sport", titre: "Quelle ville accueillera les Jeux olympiques d'été en 2028 ?", fait: "Los Angeles organisera les Jeux olympiques d'été en juillet 2028." },
      { cat: "monde", titre: "Quel pays a lancé une nouvelle sonde vers la face cachée de la Lune ?", fait: "La mission vise à prélever des échantillons inédits du bassin Pôle Sud-Aitken." },
      { cat: "culture", titre: "Quel musée parisien a battu un record de fréquentation cette année ?", fait: "Le Louvre reste le musée le plus visité au monde avec plus de 8 millions d'entrées." },
      { cat: "insolite", titre: "Quel animal a interrompu un match de football en Angleterre ?", fait: "Un écureuil a traversé la pelouse pendant deux minutes sous les applaudissements du stade." },
      { cat: "france", titre: "Quelle région française teste des trains régionaux à hydrogène ?", fait: "Plusieurs lignes régionales déploient les premières rames bimodes hydrogène et électrique." },
    ];
    const nouvelles: CarteScoop[] = Array.from({ length: 10 }, (_, i) => {
      const date = i < 7 ? "2026-11-28" : "2026-11-27";
      const position = (i % 7) + 1;
      const rarete = raretes[i % raretes.length];
      const ex = exemples[i % exemples.length];
      return {
        id: `${date}-q${position}`,
        date,
        position,
        categorie: ex.cat,
        titre: ex.titre,
        fait: ex.fait,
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
        <p className="petit">Termine le quiz du jour pour ouvrir ton premier Booster Scoop et collectionner des cartes TCG.</p>
        <div className="actions-barre">
          <Link href="/" className="bouton">Jouer au quiz du jour</Link>
          {process.env.NODE_ENV !== "production" ? (
            <button type="button" className="bouton-secondaire" onClick={ajouterCartesDev}>
              + Cartes test (dev)
            </button>
          ) : null}
        </div>
      </section>
    );
  }

  return (
    <div className="pile">
      {/* Barre de résumé & filtres compacts */}
      <section className="carte album-barre">
        <div className="album-entete">
          <div>
            <p className="gros" style={{ margin: 0 }}>
              {profil.cartes.length} carte{profil.cartes.length > 1 ? "s" : ""} collectionnée{profil.cartes.length > 1 ? "s" : ""}
            </p>
            <p className="petit" style={{ margin: "2px 0 0" }}>
              Clique sur une carte pour l&apos;inspecter ou ajoute-la à ton Deck avec l&apos;étoile.
            </p>
          </div>
          <div className="actions-barre">
            <Link href="/deck" className="bouton">
              Mon Deck ({profil.deckIds.length}/{MAX_CARTES_DECK})
            </Link>
            {process.env.NODE_ENV !== "production" ? (
              <button type="button" className="bouton-secondaire" onClick={ajouterCartesDev}>
                + Test
              </button>
            ) : null}
          </div>
        </div>

        <div className="album-filtres">
          <div className="filtres-groupe" role="group" aria-label="Filtrer par rareté">
            <button
              type="button"
              className={`puce ${filtreRarete === "toutes" ? "actif" : ""}`}
              onClick={() => setFiltreRarete("toutes")}
            >
              Toutes ({profil.cartes.length})
            </button>
            {RARETES.map((r) => (
              <button
                key={r}
                type="button"
                className={`puce ${filtreRarete === r ? "actif" : ""}`}
                onClick={() => setFiltreRarete((actuel) => (actuel === r ? "toutes" : r))}
              >
                {LIBELLE_RARETE[r]} ({compteurs[r]})
              </button>
            ))}
          </div>

          {categories.length > 1 ? (
            <div className="filtres-select-wrap">
              <label htmlFor="filtre-categorie" className="sr-only">Catégorie</label>
              <select
                id="filtre-categorie"
                className="champ-select"
                value={filtreCategorie}
                onChange={(e) => setFiltreCategorie(e.target.value)}
              >
                <option value="toutes">Toutes les catégories</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {EMOJIS_CATEGORIES[cat] ?? "📰"} {NOMS_CATEGORIES[cat] ?? cat}
                  </option>
                ))}
              </select>
            </div>
          ) : null}
        </div>
      </section>

      {/* Grille de cartes TCG */}
      {cartesFiltrees.length === 0 ? (
        <section className="carte centre">
          <p className="petit">Aucune carte ne correspond à ces filtres.</p>
          <button
            type="button"
            className="bouton-secondaire"
            onClick={() => {
              setFiltreCategorie("toutes");
              setFiltreRarete("toutes");
            }}
          >
            Réinitialiser les filtres
          </button>
        </section>
      ) : (
        <div className="grille-tcg">
          {cartesFiltrees.map((c) => {
            const dansDeck = profil.deckIds.includes(c.id);
            return (
              <CarteTCG
                key={c.id}
                carte={c}
                couleurs={couleurs}
                cliquable
                onClick={() => setSelection(c)}
                actionPied={
                  <button
                    type="button"
                    className={`tcg-bouton-deck ${dansDeck ? "actif" : ""}`}
                    title={dansDeck ? "Retirer du deck" : "Ajouter au deck"}
                    onClick={(e) => {
                      e.stopPropagation();
                      basculerFavoriDeck(c.id);
                    }}
                  >
                    {dansDeck ? "★ Deck" : "☆ Deck"}
                  </button>
                }
              />
            );
          })}
        </div>
      )}

      {/* Vraie modale centrée d'inspection */}
      {selection ? (
        <div
          className="modale-fond"
          role="dialog"
          aria-modal="true"
          aria-label={`Carte ${selection.titre}`}
          onClick={() => setSelection(null)}
        >
          <div className="modale-contenu" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="modale-fermer"
              onClick={() => setSelection(null)}
              aria-label="Fermer l'inspection"
            >
              ✕
            </button>
            <div className="modale-carte-wrap">
              <CarteTCG carte={selection} couleurs={couleurs} taille="grande" />
            </div>
            <div className="modale-infos">
              <p className="petit" style={{ margin: 0 }}>
                Édition {numeroEdition(selection.date, selection.position)} · Quiz du {dateLongue(selection.date)}
              </p>
              <div className="actions-barre">
                <button
                  type="button"
                  className="bouton"
                  onClick={() => basculerFavoriDeck(selection.id)}
                >
                  {profil.deckIds.includes(selection.id) ? "★ Retirer du deck" : "☆ Ajouter au deck"}
                </button>
                {selection.sourceUrl ? (
                  <a
                    href={selection.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="bouton-secondaire"
                  >
                    Article source ↗
                  </a>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
