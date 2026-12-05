import { clientSupabase } from "../src/lib/supabase.js";
import { estChronique, jetonsDe, ressembleA } from "../src/quiz/doublons.js";

const supabase = clientSupabase();
const { data, error } = await supabase
  .from("questions")
  .select("position, texte, date_utilisation, sujets(titre)")
  .gte("date_utilisation", "2026-11-29")
  .order("date_utilisation")
  .order("position");
if (error) throw error;
type L = { position: number; texte: string; date_utilisation: string; sujets: { titre: string } | null };
const lignes = (data ?? []) as unknown as L[];

for (const jour of ["2026-11-30", "2026-12-01", "2026-12-02"]) {
  const limite = new Date(Date.parse(jour) - 7 * 86400_000).toISOString().slice(0, 10);
  const passees = lignes.filter((l) => l.date_utilisation >= limite && l.date_utilisation < jour);
  const jetonsPasses = passees.map((l) => jetonsDe(l.texte));
  const entreesSelection = passees.map((l) => jetonsDe(`${l.texte} ${l.sujets?.titre ?? ""}`));
  const gardees: L[] = [];
  let ecartes = 0;
  console.log(`\n=== ${jour} : ${passees.length} questions des 7 jours précédents ===`);
  for (const q of lignes.filter((l) => l.date_utilisation === jour)) {
    const titre = q.sujets?.titre ?? "";
    let motif = "";
    if (estChronique(titre)) motif = "chronique";
    else if (ressembleA(titre, entreesSelection)) motif = "sujet proche d'une question récente";
    else if (ressembleA(q.texte, [...jetonsPasses, ...gardees.map((g) => jetonsDe(g.texte))])) motif = "question proche d'une autre";
    if (motif) { ecartes++; console.log(`  Q${q.position} ÉCARTÉE (${motif}) : ${q.texte.slice(0, 95)}`); } else gardees.push(q);
  }
  console.log(`  -> ${ecartes} écartée(s) sur 10`);
}
