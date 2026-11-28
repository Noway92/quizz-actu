import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { z } from "zod";
import { reglages } from "../../config/reglages.js";
import { dossierDuJour } from "../collecte/articles.js";
import { demanderJson } from "../lib/mistral.js";
import { chercherSurPixabay, chercherSurWikipedia, telecharger, type ImageTrouvee } from "./sources.js";
import { revelerReponse } from "./regles.js";

interface QuestionQuiz {
  question: string;
  choix: string[];
  categorie: string;
}

export interface ImageQuestion extends Omit<ImageTrouvee, "url"> {
  fichier: string;
  recherche: string;
}

const schemaSujets = z.object({
  sujets: z.array(z.object({ numero: z.number().int(), entite: z.string().max(80).nullable(), motCleAnglais: z.string().max(60), motCleLarge: z.string().max(40) })),
});

const SYSTEME = `Tu choisis la photo qui illustre chaque question d'un quiz d'actualité.
Pour chaque question, donne :
- "entite" : le titre exact de la page Wikipédia française d'une personne, d'un lieu, d'une organisation, d'un objet ou d'un événement présent dans l'ÉNONCÉ de la question, ou null s'il n'y a rien de concret.
  Règle absolue : l'image ne doit jamais donner la réponse. Le sujet ne doit donc être ni la bonne réponse, ni aucun des 4 choix. Si le seul sujet possible est une réponse, mets null.
  Pas de personnalité politique, pas de parti, pas de victime.
- "motCleAnglais" : 1 à 3 mots anglais décrivant une photo générique libre de droits (par exemple "drone", "stock market", "airport"), sans nom de personne et sans rien qui donne la réponse.
- "motCleLarge" : UN seul mot anglais, plus général, pour une photo de secours (par exemple "finance", "football", "technology", "city"), toujours sans rien qui donne la réponse.`;

export async function choisirSujets(questions: QuestionQuiz[]) {
  const liste = questions.map((q, i) => `${i + 1}. [${q.categorie}] ${q.question}\n   Choix : ${q.choix.join(" | ")}`).join("\n");
  const r = await demanderJson({
    modele: reglages.mistral.modeleTexteLeger,
    systeme: SYSTEME,
    utilisateur: liste,
    schema: schemaSujets,
    nomSchema: "sujets_images",
    temperature: 0.1,
  });
  return questions.map((q, i) => {
    const s = r.sujets.find((x) => x.numero === i + 1);
    const entite = s?.entite && !revelerReponse(s.entite, q.choix) ? s.entite : null;
    const propres = [s?.motCleAnglais, s?.motCleLarge, reglages.images.motCleCategorie[q.categorie]].filter((m): m is string => !!m && !revelerReponse(m, q.choix));
    return { entite, mots: [...new Set(propres)] };
  });
}

export async function trouverImages(dossier = dossierDuJour()) {
  const quiz = JSON.parse(await readFile(join(dossier, "quiz.json"), "utf8")) as { questions: QuestionQuiz[] };
  const dossierImages = join(dossier, "images");
  await mkdir(dossierImages, { recursive: true });

  const sujets = await choisirSujets(quiz.questions);
  const resultat: (ImageQuestion | null)[] = [];

  for (let i = 0; i < quiz.questions.length; i++) {
    const { entite, mots } = sujets[i];
    let trouvee: ImageTrouvee | null = null;
    let recherche = "";
    try {
      if (entite) {
        recherche = `wikipedia:${entite}`;
        trouvee = (await chercherSurWikipedia(entite, "fr")) ?? (await chercherSurWikipedia(entite, "en"));
      }
      for (const mot of mots) {
        if (trouvee) break;
        recherche = `pixabay:${mot}`;
        trouvee = await chercherSurPixabay(mot);
      }
    } catch (e) {
      console.log(`  q${i + 1} : recherche en échec (${(e as Error).message})`);
    }
    if (!trouvee) {
      console.log(`  q${i + 1} : aucune image (${entite ?? mots[0] ?? "rien à chercher"}) -> mascotte de la catégorie`);
      resultat.push(null);
      continue;
    }
    const { octets, extension } = await telecharger(trouvee.url);
    const fichier = `images/q${i + 1}.${extension}`;
    await writeFile(join(dossier, fichier), octets);
    const { url: _url, ...reste } = trouvee;
    resultat.push({ ...reste, fichier, recherche });
    console.log(`  q${i + 1} : ${trouvee.source} « ${trouvee.titre} » (${trouvee.licence})`);
  }

  await writeFile(join(dossier, "images.json"), JSON.stringify(resultat, null, 2));
  const n = resultat.filter(Boolean).length;
  console.log(`Images : ${n}/${resultat.length} questions illustrées`);
  return resultat;
}

if (process.argv[1]?.endsWith("images-quiz.ts")) await trouverImages();
