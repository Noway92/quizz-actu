import { clientSupabase } from "../lib/supabase.js";
import { consommationDuJour } from "../lib/mistral.js";
import { regrouperEnSujets } from "./regroupement.js";

const avant = await consommationDuJour();
const bilan = await regrouperEnSujets();
const apres = await consommationDuJour();
console.log(bilan);
const entree = apres.jetonsEntree - avant.jetonsEntree;
const sortie = apres.jetonsSortie - avant.jetonsSortie;
console.log(`Mistral : ${entree} jetons en entrée, ${sortie} en sortie, ≈ ${((entree * 0.15 + sortie * 0.6) / 1e6).toFixed(4)} $ (tarif Small 4)`);

const { data } = await clientSupabase()
  .from("sujets")
  .select("titre, nombre_sources, categorie")
  .gt("nombre_sources", 1)
  .order("nombre_sources", { ascending: false })
  .limit(15);
for (const s of data ?? []) console.log(`${s.nombre_sources} sources [${s.categorie}] ${s.titre}`);
