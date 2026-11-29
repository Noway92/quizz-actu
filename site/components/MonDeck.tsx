"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { CarteTCG } from "@/components/CarteTCG";
import { encoderDeck, MAX_CARTES_DECK, MIN_CARTES_DECK } from "@/lib/defi";
import {
  basculerCarteDeck,
  chargerProfilLocal,
  PROFIL_VIDE,
  sauvegarderProfilLocal,
  type CarteScoop,
  type ProfilJoueur,
} from "@/lib/profil";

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

  const pret = cartesDeck.length >= MIN_CARTES_DECK;

  return (
    <div className="pile">
      <section className="carte deck-entete">
        <div className="deck-entete-texte">
          <p className="gros" style={{ margin: 0 }}>
            Deck de défi · {cartesDeck.length}/{MAX_CARTES_DECK} cartes
          </p>
          <p className="petit" style={{ margin: "4px 0 0" }}>
            {pret
              ? "Ton deck est prêt ! Envoie le lien à un ami pour qu'il réponde à ta sélection."
              : `Ajoute au moins ${MIN_CARTES_DECK} cartes depuis l'Album pour créer un lien de défi.`}
          </p>
        </div>

        <div className="actions-barre">
          <button
            type="button"
            className="bouton"
            disabled={!pret}
            onClick={copierLienDefi}
          >
            {lienCopie ? "✓ Lien copié !" : "Défier un ami avec ce deck"}
          </button>
          <Link href="/album" className="bouton-secondaire">
            Choisir dans l&apos;Album
          </Link>
        </div>
      </section>

      {/* Grille de 10 emplacements TCG (slots remplis ou vides) */}
      <div className="grille-tcg">
        {Array.from({ length: MAX_CARTES_DECK }, (_, index) => {
          const carte = cartesDeck[index];
          const numeroSlot = String(index + 1).padStart(2, "0");

          if (carte) {
            return (
              <div key={carte.id} className="deck-slot-rempli">
                <CarteTCG
                  carte={carte}
                  couleurs={couleurs}
                  actionPied={
                    <button
                      type="button"
                      className="tcg-bouton-retirer"
                      onClick={() => retirer(carte.id)}
                      title="Retirer du deck"
                    >
                      ✕ Retirer
                    </button>
                  }
                />
              </div>
            );
          }

          return (
            <Link key={`slot-${numeroSlot}`} href="/album" className="deck-slot-vide">
              <span className="deck-slot-numero">{numeroSlot}</span>
              <span className="deck-slot-plus" aria-hidden="true">+</span>
              <span className="deck-slot-libelle">
                {index < MIN_CARTES_DECK ? "Requis pour défier" : "Emplacement libre"}
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
