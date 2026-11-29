import { existsSync } from "node:fs";
import { join } from "node:path";
import { reglages } from "../../config/reglages.js";
import { dateDuQuiz, dossierDuJour, ecrireSortie } from "../collecte/articles.js";
import { consommationDuJour } from "../lib/mistral.js";
import { enParallele } from "../lib/parallele.js";
import { ordonnerQuiz } from "./composition.js";
import { genererAccroche, genererQuestion, preparerContexte } from "./generation.js";
import { choisirSujets, cibleDifficulte, panierDe, typeQuestion, type Candidat } from "./selection.js";
import { chargerCandidats, enregistrerQuiz, type QuestionFinale } from "./stockage.js";

const sansBase = process.argv.includes("--sans-base");
const forcer = process.argv.includes("--forcer");
const editionSpeciale = process.argv.includes("--edition-speciale");
const date = dateDuQuiz();
const fichierQuiz = join(dossierDuJour(), "quiz.json");

if (existsSync(fichierQuiz) && !forcer) {
  console.log(`${fichierQuiz} existe déjà : rien à faire (--forcer pour regénérer).`);
  process.exit(0);
}

const debut = Date.now();
const avant = await consommationDuJour();
const journal = (msg: string) => console.log("  " + msg);

const candidats = await chargerCandidats();
const { retenus, reserve } = choisirSujets(candidats);
const cibles = cibleDifficulte(retenus);
console.log(`${candidats.length} sujets en base, ${retenus.length} retenus, ${reserve.length} en réserve`);
retenus.forEach((c) => console.log(`  [${c.categorie}] ${c.nombreSources} src · ${c.titre}`));

async function produire(candidat: Candidat, difficulte: 1 | 2 | 3, type: string): Promise<QuestionFinale | null> {
  const contexte = await preparerContexte(candidat);
  const resultat = await genererQuestion(contexte, { difficulte, type }, journal);
  if (!resultat) return null;
  return {
    ...resultat.question,
    difficulte,
    sujetId: candidat.id,
    sujetTitre: candidat.titre,
    sourceUrl: contexte.sources[0].url,
    sources: contexte.sources,
  };
}

const resultats = await enParallele(retenus, reglages.quiz.parallelisme, (c, i) => produire(c, cibles.get(c.id)!, typeQuestion(i)));

const questions: QuestionFinale[] = resultats.filter((r): r is QuestionFinale => r !== null);
const reservePossible = [...reserve];
let echecs = retenus.filter((_, i) => !resultats[i]).map((c) => ({ candidat: c, difficulte: cibles.get(c.id)!, type: typeQuestion(retenus.indexOf(c)) }));

while (questions.length < reglages.nombreQuestions && reservePossible.length) {
  const manque = reglages.nombreQuestions - questions.length;
  const lot = echecs.slice(0, manque).map((echec) => {
    const panier = panierDe(echec.candidat.categorie);
    const indice = Math.max(0, reservePossible.findIndex((c) => panierDe(c.categorie) === panier));
    const [remplacant] = reservePossible.splice(indice, 1);
    console.log(`Remplacement : « ${echec.candidat.titre.slice(0, 50)} » → « ${remplacant?.titre.slice(0, 50)} »`);
    return { remplacant, echec };
  }).filter((x) => x.remplacant);
  if (!lot.length) break;
  const refaits = await enParallele(lot, reglages.quiz.parallelisme, ({ remplacant, echec }) => produire(remplacant, echec.difficulte, echec.type));
  const reussis = new Set<number>();
  refaits.forEach((q, i) => {
    if (q) {
      questions.push(q);
      reussis.add(lot[i].echec.candidat.id);
    }
  });
  echecs = echecs.filter((e) => !reussis.has(e.candidat.id));
}

if (questions.length < reglages.nombreQuestions) {
  console.error(`Seulement ${questions.length} questions valides sur ${reglages.nombreQuestions} : quiz non enregistré.`);
  await ecrireSortie("quiz-incomplet.json", questions);
  process.exit(1);
}

const quiz = ordonnerQuiz(questions);
const accroche = await genererAccroche(quiz, date);
await ecrireSortie("quiz.json", { date, accroche, editionSpeciale, questions: quiz });
if (!sansBase) await enregistrerQuiz(date, quiz);

const apres = await consommationDuJour();
const entree = apres.jetonsEntree - avant.jetonsEntree;
const sortie = apres.jetonsSortie - avant.jetonsSortie;
console.log(`\nQuiz du ${date} (${quiz.length} questions) :`);
quiz.forEach((q, i) => {
  console.log(`${i + 1}. [${q.categorie} · d${q.difficulte}] ${q.question}`);
  console.log("   " + q.choix.map((c, j) => (j === q.bonneReponse ? "*" : " ") + c).join(" | "));
});
console.log(`\n${Math.round((Date.now() - debut) / 1000)} s, ${apres.appels - avant.appels} appels, ${entree} jetons en entrée, ${sortie} en sortie, ≈ ${((entree * 0.7 + sortie * 2.1) / 1e6).toFixed(3)} $`);
