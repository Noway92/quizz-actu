"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { LIBELLE_RARETE } from "@/components/Booster";
import { encoderDeck, MAX_CARTES_DECK, MIN_CARTES_DECK } from "@/lib/defi";
import {
  basculerCarteDeck,
  chargerProfilLocal,
  PROFIL_VIDE,
  sauvegarderProfilLocal,
  type CarteScoop,
  type ProfilJoueur,
} from "@/lib/profil";
import { dateLongue } from "@/lib/score";

export function MonDeck({ couleurs }: { couleurs: Record<string, string> }) {
  const [profil, setProfil] = useState<ProfilJoueur>(PROFIL_VIDE);
  const [lienCopie, setLienCopie] = useState(false);

  useEffect(() => {
    setProfil(chargerProfilLocal());
  }, []);

  const cartesDeck = useMemo(() => {
    const parId = new Map(profil.cartes.map((c) => [c.id, c]));
    return profil.deckIds.map((id) => parId.get(id)).filter((c): c is CarteScoop => Boolean(c));
  }, [profil.cartes, profil.deckIds]);

  const retirer = (id: string) => {
    setLienCopie(false);
    const maj = basculerCarteDeck(profil, id, MAX_CARTES_DECK);
    sauvegarderProfilLocal(maj);
    setProfil(maj);
  };

  const copierLienDefi = async () => {
    if (cartesDeck.length < MIN_CARTES_DECK) return;
    const code = encoderDeck({
      pseudo: profil.pseudo,
      cartes: cartesDeck.map((c) => ({ date: c.date, position: c.position })),
    });
    const url = `${window.location.origin}/deck?d=${code}`;
    try {
      await navigator.clipboard.writeText(url);
      setLienCopie(true);
    } catch {
      window.prompt("Copie ce lien de défi :", url);
    }
  };

  return (
    <div className="pile">
      <section className="carte">
        <p className="gros">
          Mon Deck ({cartesDeck.length}/{MAX_CARTES_DECK})
        </p>
        <p className="petit">
          Choisis tes cartes préférées dans l&apos;Album (avec l&apos;étoile ★) pour composer ton deck de défi
          ({MIN_CARTES_DECK} à {MAX_CARTES_DECK} cartes).
        </p>
        <div className="actions-fin" style={{ marginTop: "0.75rem" }}>
          <button
            type="button"
            className="bouton"
            disabled={cartesDeck.length < MIN_CARTES_DECK}
            onClick={copierLienDefi}
          >
            {lienCopie ? "Lien de défi copié !" : "Défier un ami avec mon deck"}
          </button>
          <Link href="/album" className="bouton-secondaire">
            Choisir des cartes dans l&apos;Album
          </Link>
        </div>
      </section>

      {!cartesDeck.length ? (
        <section className="carte centre">
          <p className="petit">Aucune carte dans ton deck pour l&apos;instant.</p>
          <Link href="/album" className="bouton">Ouvrir mon Album</Link>
        </section>
      ) : (
        <div className="grille-cartes">
          {cartesDeck.map((c) => {
            const couleur = couleurs[c.categorie] ?? "#2563eb";
            return (
              <div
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
                <div className="carte-scoop-haut" style={{ marginTop: "auto" }}>
                  <span className="petit">{dateLongue(c.date)}</span>
                  <button
                    type="button"
                    className="puce"
                    onClick={() => retirer(c.id)}
                    title="Retirer du deck"
                  >
                    ★ Retirer
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
