import Link from "next/link";
import { listerQuiz } from "@/lib/donnees";
import { dateLongue } from "@/lib/score";

export const revalidate = 300;

export default async function Archives() {
  let dates: string[] | null = null;
  try {
    dates = await listerQuiz();
  } catch (e) {
    console.error((e as Error).message);
  }
  return (
    <>
      <h1>Archives</h1>
      <section className="carte">
        {dates === null ? (
          <p>Archives momentanément indisponibles.</p>
        ) : dates.length ? (
          <ul className="archives">
            {dates.map((d) => (
              <li key={d}><Link href={`/quiz/${d}`}>Quiz du {dateLongue(d)}</Link></li>
            ))}
          </ul>
        ) : (
          <p>Aucun quiz pour l&apos;instant.</p>
        )}
      </section>
    </>
  );
}
