import Link from "next/link";
import { reglages } from "../../../config/reglages";
import { Jeu } from "@/components/Jeu";
import { MonDeck } from "@/components/MonDeck";
import { decoderDeck } from "@/lib/defi";
import { chargerQuestionsDeck, listerQuiz } from "@/lib/donnees";

export const dynamic = "force-dynamic";

export default async function PageDeck({
  searchParams,
}: {
  searchParams: Promise<{ d?: string }>;
}) {
  const { d } = await searchParams;
  if (!d) {
    return (
      <>
        <h1>Mon Deck</h1>
        <MonDeck couleurs={reglages.couleurs} />
      </>
    );
  }
  const deck = decoderDeck(d);
  if (!deck) {
    return (
      <section className="carte centre">
        <p className="gros">Lien de deck invalide ou incomplet.</p>
        <Link href="/album" className="bouton">Retour à l&apos;album</Link>
      </section>
    );
  }

  let questions;
  let dates: string[] = [];
  try {
    [questions, dates] = await Promise.all([chargerQuestionsDeck(deck.cartes), listerQuiz()]);
  } catch (e) {
    console.error((e as Error).message);
    return (
      <section className="carte centre">
        <p className="gros">Impossible de charger ce deck pour le moment.</p>
      </section>
    );
  }

  if (!questions.length) {
    return (
      <section className="carte centre">
        <p className="gros">Aucune question disponible pour ce deck.</p>
        <Link href="/" className="bouton">Jouer au quiz du jour</Link>
      </section>
    );
  }

  const dernierQuiz = dates[0] ?? deck.cartes[0].date;
  return (
    <>
      <h1>Deck de {deck.pseudo} ({questions.length} questions)</h1>
      <Jeu
        key={d}
        date={`deck-${deck.cartes[0].date}`}
        questions={questions}
        couleurs={reglages.couleurs}
        dureeChrono={reglages.site.dureeChronoSecondes}
        dernierQuiz={dernierQuiz}
        autresDates={dates}
      />
    </>
  );
}
