import { reglages } from "../../config/reglages.js";
import { ACCROCHES, DESCRIPTIONS_ACCESSOIRES, LISTE_ACCESSOIRES } from "../../config/tenues.js";
import { texteArticle } from "../collecte/texte-article.js";
import { demanderJson } from "../lib/mistral.js";
import { accrocheParDefaut, estAccrocheValide } from "./accroche.js";
import { citationPresente, problemesQuestion } from "./filtres.js";
import { accrocheSchema, questionSchema, verificationAcceptee, verificationSchema, type Question, type Verification } from "./schema.js";
import type { Candidat } from "./selection.js";

const LISTE_ACCESSOIRES_PROMPT = LISTE_ACCESSOIRES.map((a) => `- ${a} (${ACCROCHES[a]}) : ${DESCRIPTIONS_ACCESSOIRES[a]}`).join("\n");

const REGLES = `Tu écris des questions de quiz d'actualité en français pour une vidéo TikTok grand public (3 secondes de réflexion).

Règles :
- Question factuelle, neutre et accessible : on doit pouvoir la trouver en suivant l'actualité de loin, par culture générale ou par déduction. Elle se comprend SANS avoir lu l'article (cite les noms complets, précise le contexte).
- Privilégie le fait principal ou le plus parlant de l'article. JAMAIS de question de pur hasard sur un détail obscur ou anecdotique (pas d'heure exacte, pas de rang secondaire dans un classement, pas de nom d'un intervenant/auteur peu connu, pas de petit village inconnu, pas de chiffre arbitraire).
- La bonne réponse figure explicitement dans l'article. Une seule réponse possible : si la question peut avoir deux réponses justes, reformule-la.
- 4 choix courts. Les 3 mauvais choix restent crédibles (jamais absurdes, jamais « toutes les réponses »), mais doivent être NETTEMENT DISTINCTS de la bonne réponse pour éviter les pièges gratuits. Évite les choix trop proches, quasi synonymes ou facilement confondables. Pour une valeur chiffrée ou une date : jamais de suite régulière (pas 10/20/30/40) et jamais de valeurs serrées (pas 3/5/6/9 ni 2008/2010/2012/2015) : prends des paliers franchement espacés (au moins 40 % d'écart, ou au moins 5 ans d'écart pour des années). Répartis la position de la bonne réponse au hasard.
- AUCUNE politique : pas de question sur un parti, un élu, un ministre, un candidat, une élection, un vote, une loi débattue ou une prise de position. Ne nomme jamais une personnalité politique (ni dans la question, ni dans les choix, ni dans l'explication), même si l'article en parle : choisis alors un autre fait de l'article, sans personne, ou renonce.
- Pas de question sur un décès, un attentat, une victime, un mineur ou une affaire judiciaire en cours.
- Question de 140 caractères maximum, choix de 60 maximum, explication d'une phrase (160 maximum) qui énonce le fait, sans jamais parler de « l'article », « le titre » ou « selon le texte ».
- Aucun repère temporel relatif (« ce mardi », « hier », « demain », « cette semaine ») : la vidéo sera vue plus tard. Utilise une date complète ou aucun repère.
- Les chiffres et dates de la question doivent être exacts : ne jamais déformer ce qui est écrit dans l'article.`;

const CONSIGNES_DIFFICULTE = {
  1: "Difficulté 1 (facile) : fait central et très connu, trouvable immédiatement par culture générale ou logique. Les 3 mauvais choix doivent être franchement éloignés de la bonne réponse pour permettre d'éliminer facilement en 3 secondes. Évite les chiffres exacts et les noms peu connus.",
  2: "Difficulté 2 (moyenne) : fait marquant de l'article, accessible à quelqu'un qui suit les gros titres. Les 3 mauvais choix restent clairement distincts (pas de lieux voisins, pas de noms confondables, pas de chiffres rapprochés).",
  3: "Difficulté 3 (difficile) : détail un peu plus précis mais intéressant et déductible (jamais une heure, un score anecdotique ou un intervenant inconnu). Les mauvais choix appartiennent au même univers tout en restant suffisamment distincts pour ne pas ressembler à un piège de pur hasard.",
} as const;

export interface ContexteSujet {
  candidat: Candidat;
  texte: string;
  sources: { source: string; url: string }[];
}

export async function preparerContexte(candidat: Candidat): Promise<ContexteSujet> {
  const articles = [...candidat.articles].sort((a, b) => b.chapo.length - a.chapo.length);
  const principal = articles[0];
  const corps = await texteArticle(principal.url, principal.chapo);
  const complements = articles
    .slice(1, 3)
    .filter((a) => a.chapo)
    .map((a) => `Titre (${a.source}) : ${a.titre}\n${a.chapo}`);
  const texte = [`Titre (${principal.source}) : ${principal.titre}`, corps, ...complements].join("\n\n");
  return { candidat, texte, sources: articles.slice(0, 3).map((a) => ({ source: a.source, url: a.url })) };
}

export interface ResultatQuestion {
  question: Question;
  verification: Verification;
  essais: number;
}

export async function genererQuestion(
  contexte: ContexteSujet,
  cible: { difficulte: 1 | 2 | 3; type: string },
  journal: (msg: string) => void = () => {},
): Promise<ResultatQuestion | null> {
  const { effortRaisonnement, modeleTexte } = reglages.mistral;
  const titre = contexte.candidat.titre;

  for (let essai = 1; essai <= reglages.quiz.essaisParQuestion; essai++) {
    try {
      const q = await demanderJson({
        modele: modeleTexte,
        schema: questionSchema,
        nomSchema: "question",
        systeme: REGLES,
        utilisateur:
          `Catégorie du sujet : ${contexte.candidat.categorie}.\n${CONSIGNES_DIFFICULTE[cible.difficulte]}\n` +
          `Type de question souhaité : « ${cible.type} » (si l'article ne s'y prête pas naturellement sans tomber dans un détail obscur, choisis un autre type plus parlant).\n\n` +
          `Article(s) :\n${contexte.texte}\n\nÉcris UNE question. "citation" doit recopier mot pour mot une phrase de l'article qui prouve la bonne réponse. ` +
          `"difficulte" vaut ${cible.difficulte}.\n` +
          `Pour "accessoires" (0 à 2 éléments), choisis uniquement parmi cette liste fermée. Le Pigeon garde le même chapeau toute la vidéo et n'en change que 2 fois au plus : ajoute un CHAPEAU (point d'accroche "tete") seulement si le sujet impose un look très marqué. Ajoute au plus 1 OBJET (autre point d'accroche) uniquement s'il a un lien évident avec la question. Dans le doute, renvoie []. Jamais deux pièces sur le même point d'accroche, rien de politique :\n${LISTE_ACCESSOIRES_PROMPT}\n` +
          `Champ optionnel "funFact" : uniquement si la catégorie est "insolite" ou si l'article contient un chiffre/détail surprenant, une phrase très courte (≤ 100 caractères) pour l'intervention reporter du Pigeon (sinon omets-le).`,
        effortRaisonnement,
        temperature: 0.4,
      });

      if (!citationPresente(q.citation, contexte.texte)) {
        journal(`citation introuvable (${titre.slice(0, 50)}), essai ${essai}`);
        continue;
      }
      const problemes = problemesQuestion(q);
      if (problemes.length) {
        journal(`question rejetée (${problemes.join(", ")}), essai ${essai}`);
        continue;
      }

      const verification = await demanderJson({
        modele: modeleTexte,
        schema: verificationSchema,
        nomSchema: "verification",
        systeme: "Tu es un correcteur strict de quiz d'actualité. Tu ne vois que l'article et la question, pas le raisonnement de l'auteur.",
        utilisateur:
          `Article :\n${contexte.texte}\n\nQuestion : ${q.question}\nChoix : ${q.choix.map((c, i) => `${i}. ${c}`).join(" | ")}\n` +
          `Bonne réponse annoncée : ${q.bonneReponse}\n\nVérifie :\n` +
          `- bonneReponseJuste : la bonne réponse est exacte d'après l'article ;\n- autresChoixFaux : les 3 autres choix sont faux d'après l'article ;\n` +
          `- neutre : la question est factuelle, sans opinion, et se comprend seule ;\n` +
          `- ambigue : un autre choix pourrait être jugé correct, ou la question admet plusieurs lectures (true = problème) ;\n` +
          `- tropDifficile : les choix sont trop proches/confondables (ex. chiffres ou dates très serrés, lieux/noms trop voisins) OU la question porte sur un détail anecdotique impossible à deviner sans avoir lu l'article (ex. heure exacte, intervenant secondaire inconnu, petit village obscur) (true = problème) ;\n` +
          `- politique : la question ou les choix nomment une personnalité politique ou un parti, ou portent sur une élection, un vote, une loi débattue ou une prise de position politique (true = problème) ;\n` +
          `- sujetSensible : la question touche à un décès, un attentat, une victime, un mineur ou une affaire judiciaire en cours (true = problème).`,
        effortRaisonnement,
        temperature: 0.2,
      });
      if (verificationAcceptee(verification)) return { question: q, verification, essais: essai };
      journal(`refusée par le correcteur (${titre.slice(0, 50)}) : ${verification.raison}`);
    } catch (erreur) {
      journal(`erreur (${titre.slice(0, 40)}) : ${(erreur as Error).message.slice(0, 160)}`);
    }
  }
  return null;
}

const ANGLES_ACCROCHE = [
  "une question choc courte qui pique la curiosité sur un sujet du jour",
  "un teasing dynamique autour d'un chiffre ou d'un fait surprenant du jour",
  "un défi direct et rythmé pour tester sa culture actu",
  "un clin d'œil malicieux du Pigeon reporter qui lance le quiz",
] as const;

export async function genererAccroche(questions: Pick<Question, "question" | "categorie">[], date: string): Promise<string> {
  const angle = ANGLES_ACCROCHE[date.split("").reduce((s, c) => s + c.charCodeAt(0), 0) % ANGLES_ACCROCHE.length];
  const resume = questions.slice(0, 5).map((q, i) => `${i + 1}. [${q.categorie}] ${q.question}`).join("\n");
  try {
    const resultat = await demanderJson({
      modele: reglages.mistral.modeleTexteLeger,
      schema: accrocheSchema,
      nomSchema: "accroche",
      systeme:
        "Tu écris UNE accroche d'ouverture ultra-courte (maximum 10 mots, 70 caractères) pour une vidéo TikTok de quiz d'actualité en français.\n" +
        "Règles strictes :\n" +
        "- Ne JAMAIS utiliser la formulation « Tu fais combien ? » ni aucune variante.\n" +
        "- Aucune politique, aucun sujet sensible.\n" +
        "- Ton vivant, naturel, direct, sans guillemets autour de la phrase.",
      utilisateur: `Format souhaité aujourd'hui : ${angle}.\n\nAperçu des sujets du jour :\n${resume}\n\nÉcris l'accroche.`,
      temperature: 0.7,
    });
    if (estAccrocheValide(resultat.accroche)) return resultat.accroche.trim();
  } catch {
    // Repli silencieux sur l'accroche déterministe du jour.
  }
  return accrocheParDefaut(date);
}
