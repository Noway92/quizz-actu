import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "Quiz Actu : le quiz de l'actualité du jour",
  description: "Chaque jour, 10 questions sur l'actualité. Joue au quiz de la vidéo TikTok et partage ton score.",
};

export default function Racine({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr">
      <body>
        <header className="haut">
          <Link href="/" className="logo">QUIZ ACTU</Link>
          <nav className="nav">
            <Link href="/pigeon">Mon Pigeon</Link>
            <Link href="/album">Album</Link>
            <Link href="/deck">Mon Deck</Link>
            <Link href="/archives">Archives</Link>
          </nav>
        </header>
        <main>{children}</main>
      </body>
    </html>
  );
}
