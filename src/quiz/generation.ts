import { reglages } from "../../config/reglages.js";
import { ACCROCHES, DESCRIPTIONS_ACCESSOIRES, LISTE_ACCESSOIRES } from "../../config/tenues.js";
import { texteArticle } from "../collecte/texte-article.js";
import { demanderJson } from "../lib/mistral.js";
import { accrocheParDefaut, estAccrocheValide } from "./accroche.js";
import { citationPresente, problemesQuestion } from "./filtres.js";
import {
  accrocheSchema,
  questionSchema,
  triageSujetsSchema,
  verificationAcceptee,
  verificationAveugleAcceptee,
  verificationAveugleSchema,
  verificationSchema,
  type Question,
  type Verification,
} from "./schema.js";
import type { Candidat } from "./selection.js";

const LISTE_ACCESSOIRES_PROMPT = LISTE_ACCESSOIRES.map((a) => `- ${a} (${ACCROCHES[a]}) : ${DESCRIPTIONS_ACCESSOIRES[a]}`).join("\n");

const { longueurMaxQuestion, longueurMaxChoix } = reglages.quiz;

const REGLES = `Tu écris des questions de quiz d'actualité en français pour une vidéo TikTok grand public (3 secondes de réflexion).

Règles :
- Question COURTE et DIRECTE (${longueurMaxQuestion} caractères maximum, idéalement 55 à 85) : une seule phrase claire, en français simple. Supprime les détails administratifs ou trop spécifiques qui alourdissent (écris « trois élèves policiers » plutôt que « trois élèves de l'École nationale de police de Cannes-Écluse »).
- Contexte AUTONOME : on doit immédiatement comprendre de quoi on parle SANS avoir lu l'article. Jamais de référence dans le vide (« cette histoire », « ce film », « cette étude », « l'influenceuse » sans préciser).
- INTÉRÊT RÉEL : pose une question dont le grand public a envie de connaître la réponse (fait marquant, surprenant, culturel, sportif, tech ou de société). JAMAIS un détail sans intérêt dont tout le monde se fiche (pas de date d'arrêté préfectoral, pas d'heure exacte, pas de chiffre d'étude obscure, pas de détail d'une œuvre inconnue, pas d'intervenant secondaire inconnu).
- Accessible en 3 secondes : on doit pouvoir trouver en suivant l'actualité de loin, par culture générale ou par logique/élimination. Factuelle et neutre, sans opinion ni jugement.
- La bonne réponse figure explicitement dans l'article. Une seule réponse possible : si la question peut avoir deux réponses justes, reformule-la.
- 4 choix ULTRA-COURTS et DIRECTS (${longueurMaxChoix} caractères maximum, idéalement 1 à 4 mots : un nom, un lieu, un pays, une action simple). Langage courant compris par tout le monde, pas de jargon administratif ni de phrases entières (ex. « Ils ont été renvoyés », « Un blâme », « Une mutation », « Une amende » plutôt que « Renvoyés pour inaptitude à la fonction »).
- Les 3 mauvais choix restent crédibles (jamais absurdes, jamais « toutes les réponses »), mais NETTEMENT DISTINCTS de la bonne réponse pour éviter les pièges gratuits. Pour une valeur chiffrée ou une année : jamais de suite régulière (pas 10/20/30/40) et jamais de valeurs serrées (au moins 40 % d'écart, ou au moins 5 ans pour des années). Répartis la position de la bonne réponse au hasard.
- AUCUNE politique : pas de question sur un parti, un élu, un ministre, un candidat, une élection, un vote, une loi débattue ou une prise de position. Ne nomme jamais une personnalité politique (ni dans la question, ni dans les choix, ni dans l'explication), même si l'article en parle : choisis alors un autre fait de l'article, sans personne, ou renonce.
- Pas de question sur un décès, un attentat, une victime, un mineur ou une affaire judiciaire en cours.
- Explication d'une phrase (160 caractères maximum) simple et directe, sans jamais parler de « l'article », « le titre » ou « selon le texte ».
- Aucun repère temporel relatif (« ce mardi », « hier », « demain », « cette semaine ») : la vidéo sera vue plus tard. Utilise une date complète ou aucun repère.
- Les chiffres et dates de la question doivent être exacts : ne jamais déformer ce qui est écrit dans l'article.`;

const CONSIGNES_DIFFICULTE = {
  1: "Difficulté 1 (facile) : fait central très connu ou trouvable immédiatement par culture générale ou bon sens. Question très courte, 4 choix très courts (1 à 3 mots) franchement éloignés pour éliminer vite en 3 secondes. INTERDIT : chiffres exacts, pourcentages, dates précises et noms peu connus.",
  2: "Difficulté 2 (moyenne) : fait marquant et intéressant de l'article, accessible à quelqu'un qui suit les gros titres ou raisonne 3 secondes. Choix courts (1 à 4 mots) clairement distincts. INTERDIT : dates exactes jour/mois et statistiques obscures.",
  3: "Difficulté 3 (difficile) : fait un peu plus précis ou culture générale liée à l'actu, mais toujours INTÉRESSANT et déductible (jamais de pure loterie ni de détail bureaucratique). Choix courts et suffisamment distincts.",
} as const;

const LIBELLES_DIFFICULTE = {
  1: "facile (très accessible, trouvable par bon sens, culture générale ou grosse actu en 3 s)",
  2: "moyenne (accessible via les gros titres ou une déduction simple, pas de date exacte ni stat obscure)",
  3: "difficile (challenge intéressant ou culture générale liée à l'actu, sans pure loterie)",
} as const;

export async function noterInteretSujets(
  candidats: Candidat[],
  journal: (msg: string) => void = () => {},
): Promise<Map<number, number>> {
  const notes = new Map<number, number>();
  if (candidats.length === 0) return notes;
  const liste = candidats
    .map((c) => {
      const chapo = c.articles.reduce((m, a) => (a.chapo.length > m.length ? a.chapo : m), "").slice(0, 140);
      return `#${c.id} [${c.categorie} · ${c.nombreSources} src] ${c.titre}${chapo ? " — " + chapo : ""}`;
    })
    .join("\n");
  try {
    const resultat = await demanderJson({
      modele: reglages.mistral.modeleTexteLeger,
      schema: triageSujetsSchema,
      nomSchema: "triage_sujets",
      temperature: 0.1,
      systeme:
        "Tu es rédacteur en chef d'un quiz d'actualité grand public sur TikTok en français.\n" +
        "Note chaque sujet de 1 à 5 selon l'ENVIE qu'il donne au grand public de connaître la réponse :\n" +
        "- 5 : gros sujet marquant, populaire, culturel, sportif, tech, insolite ou sociétal dont tout le monde a envie de savoir la réponse.\n" +
        "- 4 : bon sujet national ou international clair, intéressant et accessible.\n" +
        "- 3 : sujet correct mais un peu moins connu ou moins accrocheur.\n" +
        "- 2 : sujet trop local, bureaucratique, administratif ou de niche (arrêté préfectoral, rapport régional ancien, détail mineur).\n" +
        "- 1 : sans intérêt grand public (« on s'en fout » : petit fait local, œuvre confidentielle inconnue, statistique obscure).",
      utilisateur: `Note chaque sujet ci-dessous de 1 à 5 (renvoie une note pour chaque id) :\n\n${liste}`,
    });
    const idsValides = new Set(candidats.map((c) => c.id));
    for (const n of resultat.notes) {
      if (idsValides.has(n.id)) notes.set(n.id, n.interet);
    }
  } catch (erreur) {
    journal(`tri éditorial ignoré : ${(erreur as Error).message.slice(0, 120)}`);
  }
  return notes;
}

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
  const { effortRaisonnement, modeleTexte, modeleTexteLeger } = reglages.mistral;
  const titre = contexte.candidat.titre;
  let dernierRefus = "";

  for (let essai = 1; essai <= reglages.quiz.essaisParQuestion; essai++) {
    try {
      const retourPrecedent = dernierRefus
        ? `\n\nIMPORTANT — Ta tentative précédente a été refusée : ${dernierRefus}. Corrige ce problème (raccourcis, simplifie ou choisis un angle plus intéressant et plus clair sur l'article).`
        : "";
      const q = await demanderJson({
        modele: modeleTexte,
        schema: questionSchema,
        nomSchema: "question",
        systeme: REGLES,
        utilisateur:
          `Catégorie du sujet : ${contexte.candidat.categorie}.\n${CONSIGNES_DIFFICULTE[cible.difficulte]}\n` +
          `Angle suggéré (facultatif) : « ${cible.type} » — change librement si un autre angle donne une question plus courte, plus naturelle et plus intéressante.\n\n` +
          `Article(s) :\n${contexte.texte}\n\nÉcris UNE question courte (≤ ${longueurMaxQuestion} car.) avec 4 choix très courts (≤ ${longueurMaxChoix} car., 1 à 4 mots). ` +
          `"citation" doit recopier mot pour mot une phrase de l'article qui prouve la bonne réponse. "difficulte" vaut ${cible.difficulte}.\n` +
          `Pour "accessoires" (0 à 2 éléments), choisis uniquement parmi cette liste fermée. Le Pigeon garde le même chapeau toute la vidéo et n'en change que 2 fois au plus : ajoute un CHAPEAU (point d'accroche "tete") seulement si le sujet impose un look très marqué. Ajoute au plus 1 OBJET (autre point d'accroche) uniquement s'il a un lien évident avec la question. Dans le doute, renvoie []. Jamais deux pièces sur le même point d'accroche, rien de politique :\n${LISTE_ACCESSOIRES_PROMPT}\n` +
          `Champ optionnel "funFact" : uniquement si la catégorie est "insolite" ou si l'article contient un chiffre/détail surprenant, une phrase très courte (≤ 100 caractères) pour l'intervention reporter du Pigeon (sinon omets-le).` +
          retourPrecedent,
        effortRaisonnement,
        temperature: 0.4,
      });

      if (!citationPresente(q.citation, contexte.texte)) {
        dernierRefus = "la citation ne figure pas mot pour mot dans l'article";
        journal(`citation introuvable (${titre.slice(0, 50)}), essai ${essai}`);
        continue;
      }
      const problemes = problemesQuestion(q, cible.difficulte);
      if (problemes.length) {
        dernierRefus = problemes.join(", ");
        journal(`question rejetée (${dernierRefus}), essai ${essai}`);
        continue;
      }

      // Contrôle à l'aveugle (sans l'article) pour éviter le biais rétrospectif : vérifie clarté, intérêt, concision et facilité réelle.
      const aveugle = await demanderJson({
        modele: modeleTexteLeger,
        schema: verificationAveugleSchema,
        nomSchema: "verification_aveugle",
        systeme:
          "Tu es un joueur français grand public qui découvre une question de quiz TikTok (3 secondes pour répondre), SANS avoir lu l'article source. Sois exigeant.",
        utilisateur:
          `Niveau visé : difficulté ${cible.difficulte}/3 — ${LIBELLES_DIFFICULTE[cible.difficulte]}.\n\n` +
          `Question : ${q.question}\nChoix : ${q.choix.map((c, i) => `${i}. ${c}`).join(" | ")}\n` +
          `Bonne réponse annoncée : ${q.bonneReponse}\n\nÉvalue (true = bon, false = problème) :\n` +
          `- comprehensibleSeule : on comprend immédiatement de quoi on parle sans avoir lu l'article (pas de « cette histoire », « ce film », ni contexte manquant) ;\n` +
          `- interessante : le grand public a vraiment envie de connaître la réponse (false si c'est un détail sans intérêt, un arrêté local, une date arbitraire ou une micro-info dont tout le monde se fiche) ;\n` +
          `- formulationSimple : question et choix courts, directs, en français correct et naturel, sans jargon administratif ni détails trop spécifiques ni mot tronqué, lisibles en 3 secondes ;\n` +
          `- niveauAdapte : un joueur qui suit l'actu de loin (sans avoir lu l'article) a une vraie chance de trouver ou d'éliminer les mauvais choix pour ce niveau de difficulté (false si c'est de la pure devinette, une date exacte ou un chiffre/nom trop obscur).`,
        temperature: 0.1,
      });
      if (!verificationAveugleAcceptee(aveugle)) {
        dernierRefus = aveugle.raison;
        journal(`refusée à l'aveugle (${titre.slice(0, 50)}) : ${aveugle.raison}`);
        continue;
      }

      const verification = await demanderJson({
        modele: modeleTexte,
        schema: verificationSchema,
        nomSchema: "verification",
        systeme: "Tu es un correcteur strict de quiz d'actualité. Tu ne vois que l'article et la question, pas le raisonnement de l'auteur.",
        utilisateur:
          `Article :\n${contexte.texte}\n\nNiveau visé : difficulté ${cible.difficulte}/3 (${LIBELLES_DIFFICULTE[cible.difficulte]}).\n` +
          `Question : ${q.question}\nChoix : ${q.choix.map((c, i) => `${i}. ${c}`).join(" | ")}\n` +
          `Bonne réponse annoncée : ${q.bonneReponse}\n\nVérifie :\n` +
          `- bonneReponseJuste : la bonne réponse est exacte d'après l'article ;\n- autresChoixFaux : les 3 autres choix sont faux d'après l'article ;\n` +
          `- neutre : la question est factuelle, sans opinion, et se comprend seule ;\n` +
          `- ambigue : un autre choix pourrait être jugé correct, ou la question admet plusieurs lectures (true = problème) ;\n` +
          `- tropDifficile : la question porte sur un détail anecdotique/secondaire de l'article, une date ou un chiffre arbitraire, ou des choix trop proches pour le niveau ${cible.difficulte}/3 (true = problème) ;\n` +
          `- politique : la question ou les choix nomment une personnalité politique ou un parti, ou portent sur une élection, un vote, une loi débattue ou une prise de position politique (true = problème) ;\n` +
          `- sujetSensible : la question touche à un décès, un attentat, une victime, un mineur ou une affaire judiciaire en cours (true = problème).`,
        effortRaisonnement,
        temperature: 0.2,
      });
      if (verificationAcceptee(verification)) return { question: q, verification, essais: essai };
      dernierRefus = verification.raison;
      journal(`refusée par le correcteur (${titre.slice(0, 50)}) : ${verification.raison}`);
    } catch (erreur) {
      dernierRefus = (erreur as Error).message.slice(0, 140);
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
