import { notFound } from "next/navigation";
import { reglages } from "../../config/reglages";
import { Jeu } from "@/components/Jeu";
import { chargerQuiz, listerQuiz, type QuizSite } from "@/lib/donnees";
import { dateLongue } from "@/lib/score";

const Message = ({ texte }: { texte: string }) => (
  <section className="carte centre"><p className="gros">{texte}</p></section>
);

export async function PageQuiz({ date }: { date?: string }) {
  let dates: string[];
  let quiz: QuizSite | null = null;
  try {
    dates = await listerQuiz();
    const cible = date ?? dates[0];
    if (!cible) return <Message texte="Le premier quiz arrive bientôt !" />;
    quiz = await chargerQuiz(cible);
  } catch (e) {
    console.error((e as Error).message);
    return <Message texte="Le quiz est momentanément indisponible. Reviens dans quelques minutes !" />;
  }
  if (!quiz) notFound();
  return (
    <>
      <h1>Quiz du {dateLongue(quiz.date)}</h1>
      <Jeu
        key={quiz.date}
        date={quiz.date}
        questions={quiz.questions}
        couleurs={reglages.couleurs}
        dureeChrono={reglages.site.dureeChronoSecondes}
        dernierQuiz={dates[0] ?? quiz.date}
        autresDates={dates.filter((d) => d !== quiz.date)}
      />
    </>
  );
}
