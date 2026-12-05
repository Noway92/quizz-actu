import { existsSync } from "node:fs";
import { join } from "node:path";
import { reglages } from "../../config/reglages.js";
import { dateDuQuiz, dossierDuJour, ecrireSortie } from "../collecte/articles.js";
import { consommationDuJour } from "../lib/mistral.js";
import { enParallele } from "../lib/parallele.js";
import { ordonnerQuiz } from "./composition.js";
import { jetonsDe, ressembleA } from "./doublons.js";
import { accrocheParDefaut } from "./accroche.js";
import { genererQuestion, noterInteretSujets, preparerContexte } from "./generation.js";
import { choisirSujets, cibleDifficulte, panierDe, preparerCandidatsTriage, typeQuestion, type Candidat } from "./selection.js";
import { chargerCandidats, chargerQuestionsRecentes, enregistrerQuiz, type QuestionFinale } from "./stockage.js";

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
const passees = await chargerQuestionsRecentes(date);
const maintenant = Date.now();
const textesDejaPoses = passees.map((q) => `${q.texte} ${q.sujetTitre}`);
const aTrier = preparerCandidatsTriage(candidats, maintenant, textesDejaPoses);
const notesInteret = await noterInteretSujets(aTrier, journal);
const { retenus, reserve } = choisirSujets(candidats, maintenant, textesDejaPoses, notesInteret);
const cibles = cibleDifficulte(retenus, notesInteret);
console.log(
  `${candidats.length} sujets en base, ${aTrier.length} notés, ${retenus.length} retenus, ${reserve.length} en réserve (${passees.length} questions des derniers jours comparées)`,
);
retenus.forEach((c) => {
  const note = notesInteret.get(c.id);
  console.log(`  [${c.categorie}] ${c.nombreSources} src${note ? ` · intérêt ${note}/5` : ""} · ${c.titre}`);
});

// Un sujet peut mélanger plusieurs actus : on compare aussi les questions elles-mêmes, aux questions récentes et entre elles.
const jetonsPasses = passees.map((q) => jetonsDe(q.texte));
const estDoublon = (q: QuestionFinale, gardees: QuestionFinale[]) => {
  const doublon = ressembleA(q.question, [...jetonsPasses, ...gardees.map((g) => jetonsDe(g.question))]);
  if (doublon) console.log(`  Doublon écarté : ${q.question}`);
  return doublon;
};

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

const gardees: QuestionFinale[] = [];
const doublons: QuestionFinale[] = [];
const resultats = (await enParallele(retenus, reglages.quiz.parallelisme, (c, i) => produire(c, cibles.get(c.id)!, typeQuestion(i)))).map((q) => {
  if (!q) return null;
  if (estDoublon(q, gardees)) {
    doublons.push(q);
    return null;
  }
  gardees.push(q);
  return q;
});

const questions: QuestionFinale[] = [...gardees];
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
    if (!q) return;
    if (estDoublon(q, questions)) {
      doublons.push(q);
      return;
    }
    questions.push(q);
    reussis.add(lot[i].echec.candidat.id);
  });
  echecs = echecs.filter((e) => !reussis.has(e.candidat.id));
}

// Plus de sujets de réserve : mieux vaut un quiz complet avec une question proche d'une autre que pas de vidéo du tout.
while (questions.length < reglages.nombreQuestions && doublons.length) {
  const q = doublons.shift()!;
  console.warn(`  Quiz complété faute de sujets distincts, question proche d'une autre conservée : ${q.question}`);
  questions.push(q);
}

if (questions.length < reglages.nombreQuestions) {
  console.error(`Seulement ${questions.length} questions valides sur ${reglages.nombreQuestions} : quiz non enregistré.`);
  await ecrireSortie("quiz-incomplet.json", questions);
  process.exit(1);
}

const quiz = ordonnerQuiz(questions);
const accroche = accrocheParDefaut(date);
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
