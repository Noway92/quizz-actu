import { clientSupabase } from "../src/lib/supabase.js";
import { jetonsDe } from "../src/quiz/doublons.js";

const supabase = clientSupabase();
const { data, error } = await supabase.from("sujets").select("id, titre, premiere_apparition, articles(titre)").gte("premiere_apparition", "2026-11-29T23:00:00Z").limit(2000);
if (error) throw error;
type S = { id: number; titre: string; articles: { titre: string }[] };
const sujets = (data ?? []) as unknown as S[];
const riche = new Map(sujets.map((s) => [s.id, jetonsDe([s.titre, ...s.articles.slice(0, 4).map((a) => a.titre)].join(" "))]));
const communs = (a: Set<string>, b: Set<string>) => { let n = 0; for (const m of a) if (b.has(m)) n++; return n; };
const cas: [string, number, number][] = [["pandas 1507/1509", 1507, 1509], ["coupe de france 1301/1414", 1301, 1414]];
for (const [nom, a, b] of cas) console.log(nom, "communs riches =", communs(riche.get(a)!, riche.get(b)!), [...riche.get(a)!].filter((m) => riche.get(b)!.has(m)).join(","));
const ids = sujets.map((s) => s.id);
for (const k of [3, 4, 5, 6]) {
  let n = 0;
  for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) if (communs(riche.get(ids[i])!, riche.get(ids[j])!) >= k) n++;
  console.log(`seuil ${k} : ${n} paires proches sur ${ids.length} sujets`);
}
