import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { dossierDuJour } from "../collecte/articles.js";
import { resoudreAccroche } from "../quiz/accroche.js";
import { enParallele } from "../lib/parallele.js";
import { assembler } from "./assemblage.js";
import { dureeWav } from "./audio.js";
import { appliquerEffetPigeonReporter, texteInterventionReporter } from "./effet-pigeon.js";
import { fichierPhraseFixe, phrasesPresentes, CATALOGUE, reactionFixe } from "./phrases-fixes.js";
import { synthetiserControle, seuilPour, type ResultatSynthese } from "./synthese.js";
import { LETTRES, niveauDifficulte, textesIntro, textesOutro, texteLettreReponse, texteNumeroQuestion } from "./textes.js";

interface QuestionQuiz {
  question: string;
  choix: string[];
  bonneReponse: number;
  difficulte: number;
  categorie?: string;
  funFact?: string;
}

export interface OptionsAudioQuiz {
  accroche?: string;
  editionSpeciale?: boolean;
}

export interface PlanAudio {
  intro: { fichier: string; duree: number };
  outro: { fichier: string; duree: number };
  questions: {
    lecture: { fichier: string; duree: number };
    reponse: { fichier: string; duree: number };
    reporter?: { fichier: string; duree: number };
  }[];
}

async function avecReprises<T>(tache: () => Promise<T>, essais = 3): Promise<T> {
  let derniere: unknown;
  for (let i = 1; i <= essais; i++) {
    try {
      return await tache();
    } catch (e) {
      derniere = e;
      await new Promise((ok) => setTimeout(ok, 2000 * i));
    }
  }
  throw derniere;
}

export async function genererAudios(
  questions: QuestionQuiz[],
  voixId: string,
  dossier = dossierDuJour(),
  options: OptionsAudioQuiz = {},
): Promise<PlanAudio> {
  const dossierTts = join(dossier, "tts");
  const dossierAudio = join(dossier, "audio");
  await mkdir(dossierTts, { recursive: true });
  await mkdir(dossierAudio, { recursive: true });

  const rapport: Record<string, ResultatSynthese & { texte: string }> = {};
  const demandes = new Map<string, Promise<string>>();

  const clipTts = (id: string, texte: string): Promise<string> => {
    if (!demandes.has(id)) {
      demandes.set(
        id,
        (async () => {
          const chemin = join(dossierTts, `${id}.wav`);
          const memo = join(dossierTts, `${id}.json`);
          if (existsSync(chemin) && existsSync(memo)) {
            const ancien = JSON.parse(await readFile(memo, "utf8"));
            if (ancien.texte === texte) {
              rapport[id] = ancien;
              return chemin;
            }
          }
          const resultat = await avecReprises(() => synthetiserControle(texte, voixId, chemin));
          rapport[id] = { ...resultat, texte };
          await writeFile(memo, JSON.stringify(rapport[id], null, 2));
          return chemin;
        })(),
      );
    }
    return demandes.get(id)!;
  };
  const clipFixe = async (id: string, texteSecours: string) => fichierPhraseFixe(id) ?? clipTts(id, texteSecours);

  const morceaux: { id: string; clips: () => Promise<string[]>; effetReporter?: boolean }[] = [
    {
      id: "intro",
      clips: async () => [
        options.accroche || options.editionSpeciale
          ? await clipTts("intro", textesIntro(options.accroche, options.editionSpeciale))
          : await clipFixe("intro", textesIntro()),
      ],
    },
    { id: "outro", clips: async () => [await clipFixe("outro", textesOutro())] },
    ...questions.flatMap((q, i) => {
      const n = i + 1;
      const intervention = texteInterventionReporter(
        { categorie: q.categorie ?? "france", difficulte: q.difficulte, funFact: q.funFact },
        n,
        options.editionSpeciale,
      );
      const liste: { id: string; clips: () => Promise<string[]>; effetReporter?: boolean }[] = [
        {
          id: `q${n}-lecture`,
          // Sans enregistrement, numéro et question partent dans le même appel : une phrase courte seule (« Question six. ») peut être lue à l'anglaise.
          clips: async () => {
            const fixe = fichierPhraseFixe(`question-${n}`);
            return fixe ? [fixe, await clipTts(`q${n}-question`, `[emotion=excited]${q.question}`)] : [await clipTts(`q${n}-lecture-complet`, `${texteNumeroQuestion(n)} ${q.question}`)];
          },
        },
        {
          id: `q${n}-reponse`,
          clips: async () => {
            const reaction = reactionFixe(niveauDifficulte(q.difficulte), i);
            const fixe = fichierPhraseFixe(`reponse-${LETTRES[q.bonneReponse]}`);
            const parlee = fixe
              ? [fixe, await clipTts(`q${n}-bonne`, `[emotion=excited]${q.choix[q.bonneReponse]}.`)]
              : [await clipTts(`q${n}-reponse-complet`, `${texteLettreReponse(q.bonneReponse)} ${q.choix[q.bonneReponse]}.`)];
            return [...parlee, ...(reaction ? [reaction] : [])];
          },
        },
      ];
      if (intervention) {
        liste.push({
          id: `q${n}-reporter`,
          effetReporter: true,
          clips: async () => [await clipTts(`q${n}-reporter`, `[emotion=excited]${intervention}`)],
        });
      }
      return liste;
    }),
  ];

  const durees = new Map<string, number>();
  await enParallele(morceaux, 4, async ({ id, clips, effetReporter }) => {
    const sortie = join(dossierAudio, `${id}.wav`);
    if (effetReporter) {
      const brut = join(dossierAudio, `${id}-brut.wav`);
      assembler(await clips(), brut);
      appliquerEffetPigeonReporter(brut, sortie);
    } else {
      assembler(await clips(), sortie);
    }
    durees.set(id, dureeWav(await readFile(sortie)));
    console.log(`  ${id} : ${durees.get(id)!.toFixed(1)} s`);
  });

  await writeFile(join(dossier, "controle-voix.json"), JSON.stringify(rapport, null, 2));
  const faibles = Object.entries(rapport).filter(([, r]) => r.fidelite < seuilPour(r.texte));
  if (faibles.length) {
    console.log(`\n${faibles.length} clip(s) sous le seuil de fidélité après 3 essais :`);
    for (const [id, r] of faibles) console.log(`  ${id} : ${(r.fidelite * 100).toFixed(0)} % — « ${r.entendu} »`);
  }

  const piece = (id: string) => ({ fichier: `${id}.wav`, duree: durees.get(id)! });
  return {
    intro: piece("intro"),
    outro: piece("outro"),
    questions: questions.map((_, i) => {
      const idRep = `q${i + 1}-reporter`;
      return {
        lecture: piece(`q${i + 1}-lecture`),
        reponse: piece(`q${i + 1}-reponse`),
        ...(durees.has(idRep) ? { reporter: piece(idRep) } : {}),
      };
    }),
  };
}

if (process.argv[1]?.endsWith("audio-quiz.ts")) {
  const voixId = process.env.MISTRAL_VOIX_ID;
  if (!voixId) throw new Error("MISTRAL_VOIX_ID manquant dans .env");
  const dossier = dossierDuJour();
  const quiz = JSON.parse(await readFile(join(dossier, "quiz.json"), "utf8"));
  console.log(`Phrases fixes enregistrées : ${phrasesPresentes().length}/${CATALOGUE.length}`);
  const plan = await genererAudios(quiz.questions, voixId, dossier, {
    accroche: resoudreAccroche(quiz.accroche, quiz.date),
    editionSpeciale: quiz.editionSpeciale,
  });
  await writeFile(join(dossier, "audio", "plan.json"), JSON.stringify(plan, null, 2));
  const total = plan.intro.duree + plan.outro.duree + plan.questions.reduce((s, q) => s + q.lecture.duree + q.reponse.duree, 0);
  console.log(`Audio du jour prêt (${total.toFixed(0)} s de voix)`);
}
