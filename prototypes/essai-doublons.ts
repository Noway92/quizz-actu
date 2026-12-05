import { clientSupabase } from "../src/lib/supabase.js";
import { estChronique, jetonsDe, sontProches } from "../src/quiz/doublons.js";

const supabase = clientSupabase();
const { data, error } = await supabase
  .from("questions")
  .select("position, texte, sujet_id, date_utilisation, sujets(titre, articles(titre))")
  .gte("date_utilisation", "2026-11-29")
  .order("date_utilisation")
  .order("position");
if (error) throw error;

type Ligne = { position: number; texte: string; date_utilisation: string; sujets: { titre: string; articles: { titre: string }[] } | null };
const lignes = (data ?? []) as unknown as Ligne[];
const candidat = (l: Ligne) => jetonsDe(l.sujets?.titre ?? "");
const passe = (l: Ligne) => jetonsDe(`${l.texte} ${l.sujets?.titre ?? ""}`);

console.log("== Doublons détectés (jours précédents sur 7 j, et au sein du même quiz) ==");
for (const l of lignes) {
  const d = new Date(l.date_utilisation).getTime();
  for (const p of lignes) {
    const dp = new Date(p.date_utilisation).getTime();
    const memeJour = dp === d;
    const avant = dp < d && d - dp <= 7 * 86400_000;
    if (!avant && !(memeJour && p.position < l.position)) continue;
    if (sontProches(candidat(l), passe(p))) console.log(`${l.date_utilisation} Q${l.position} ~ ${p.date_utilisation} Q${p.position}\n   ${l.texte.slice(0, 90)}\n   ${p.texte.slice(0, 90)}`);
  }
}

console.log("\n== Sujets de questions considérés comme chroniques ==");for (const l of lignes) {
  const titres = [l.sujets?.titre ?? "", ...(l.sujets?.articles ?? []).map((a) => a.titre)];
  if (estChronique(l.sujets?.titre ?? "") ) console.log(`${l.date_utilisation} Q${l.position}: ${l.sujets?.titre}`);
  else if (titres.slice(1).length && titres.slice(1).every(estChronique)) console.log(`(tous articles) ${l.date_utilisation} Q${l.position}: ${l.sujets?.titre}`);
}

console.log("\n== Candidats du 2 déc. (sujets apparus le 1er-2 déc.) proches d'une question posée du 25 nov. au 1er déc. ==");
const { data: sujets, error: e2 } = await supabase.from("sujets").select("id, titre, nombre_sources, articles(titre)").gte("premiere_apparition", "2026-11-30T23:00:00Z").limit(1000);
if (e2) throw e2;
const posees = lignes.filter((l) => l.date_utilisation < "2026-12-02");
let nb = 0, nbChro = 0;
for (const s of (sujets ?? []) as unknown as { id: number; titre: string; articles: { titre: string }[] }[]) {
  const jc = jetonsDe(s.titre);
  if (estChronique(s.titre)) { nbChro++; console.log(`  [chronique] ${s.titre.slice(0, 100)}`); continue; }
  const p = posees.find((q) => sontProches(jc, passe(q)));
  if (p) { nb++; console.log(`  - ${s.titre.slice(0, 85)}\n      ~ ${p.date_utilisation} Q${p.position}: ${p.texte.slice(0, 80)}`); }
}
console.log(`${(sujets ?? []).length} sujets, ${nb} proches d'une question déjà posée, ${nbChro} chroniques`);

