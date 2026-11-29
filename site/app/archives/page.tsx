import { CalendrierSerie } from "@/components/CalendrierSerie";
import { listerQuiz } from "@/lib/donnees";

export const revalidate = 300;

export const metadata = {
  title: "Archives & Série — Quiz Actu",
  description: "Suis ta série quotidienne, débloque des paliers de régularité et rejoue aux anciens quiz.",
};

export default async function Archives() {
  let dates: string[] | null = null;
  try {
    dates = await listerQuiz();
  } catch (e) {
    console.error((e as Error).message);
  }
  return (
    <>
      <h1>Archives &amp; Série</h1>
      {dates === null ? (
        <section className="carte">
          <p>Archives momentanément indisponibles.</p>
        </section>
      ) : (
        <CalendrierSerie datesDisponibles={dates} />
      )}
    </>
  );
}
