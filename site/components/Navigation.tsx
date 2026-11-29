"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { MIN_CARTES_DECK } from "@/lib/defi";
import { chargerProfilLocal } from "@/lib/profil";

const LIENS = [
  { href: "/", libelle: "Quiz", estActif: (p: string) => p === "/" || p.startsWith("/quiz/") },
  { href: "/pigeon", libelle: "Mon Pigeon", estActif: (p: string) => p.startsWith("/pigeon") },
  { href: "/album", libelle: "Album", estActif: (p: string) => p.startsWith("/album") },
  { href: "/deck", libelle: "Mon Deck", estActif: (p: string) => p.startsWith("/deck") },
  { href: "/archives", libelle: "Archives", estActif: (p: string) => p.startsWith("/archives") },
];

export function Navigation() {
  const pathname = usePathname() ?? "/";
  const [nbDeck, setNbDeck] = useState(0);
  const [serie, setSerie] = useState(0);

  useEffect(() => {
    const maj = () => {
      const p = chargerProfilLocal();
      setNbDeck(p.deckIds.length);
      setSerie(p.serie);
    };
    maj();
    window.addEventListener("storage", maj);
    return () => window.removeEventListener("storage", maj);
  }, [pathname]);

  return (
    <header className="haut">
      <Link href="/" className="logo" aria-label="Quiz Actu — Accueil">
        QUIZ ACTU
      </Link>
      <nav className="nav" aria-label="Navigation principale">
        {LIENS.map((lien) => {
          const actif = lien.estActif(pathname);
          const pastilleDeck = lien.href === "/deck" && nbDeck >= MIN_CARTES_DECK;
          return (
            <Link
              key={lien.href}
              href={lien.href}
              className={`nav-lien ${actif ? "actif" : ""}`}
              aria-current={actif ? "page" : undefined}
            >
              <span>{lien.libelle}</span>
              {pastilleDeck ? <span className="nav-pastille" aria-label={`${nbDeck} cartes prêtes`}>{nbDeck}</span> : null}
            </Link>
          );
        })}
        {serie > 0 ? (
          <Link href="/archives" className="nav-serie" title="Série en cours">
            🔥 {serie} j
          </Link>
        ) : null}
      </nav>
    </header>
  );
}
