# Faisabilité (étape 0)

Résultats au 2026-11-17. Les lignes « à faire » restent ouvertes.

## 1. Flux RSS (testés avec `npm run tester-flux`)

| Source | Résultat | Remarque |
|---|---|---|
| franceinfo (`titres.rss`) | OK, 30 articles, 27 < 24 h | chapô moyen ~200 car. |
| Le Monde (une) | OK, 16 articles | chapô ~230 car. |
| 20 Minutes (une) | OK, 30 articles | chapô ~170 car. |
| Le Parisien | OK, 100 articles | **titres seuls : ni date ni chapô** (la date vient du `lastBuildDate`). Utile comme signal d'importance, pas comme source de questions. |
| Ouest-France | OK, 10 articles | chapô ~300 car. |
| Libération | OK, 20 articles | chapô ~235 car. |
| BFM | **KO** : connexion coupée (`ECONNRESET`) pour Node, même avec un autre User-Agent | Retiré. Le blocage est sur l'empreinte TLS, pas réparable proprement. |
| L'Équipe | OK, 50 articles | 34 chapôs utiles |
| Numerama | OK, 15 articles | refuse un User-Agent long ou sans en-tête `Accept` (403) |
| France Culture | OK, 20 articles | |
| franceinfo Monde | OK, 20 articles | |
| 20 Minutes Insolite | OK, 20 articles, mais 2 seulement < 24 h | flux peu actif : prévoir 48 h pour l'insolite |

Leçon : `src/lib/http.ts` envoie un User-Agent court (`QuizActuBot/0.1`) et des en-têtes `Accept` / `Accept-Language`, sinon
20 Minutes et Numerama répondent 500 ou 403.

## 2. Mistral (réglé le 2026-11-17 soir)
Nouvelle clé : Large 4 (`mistral-large-latest`), Medium 3.5 et Small 4 répondent. Modèles : TTS `voxtral-mini-tts-latest`,
transcription `voxtral-mini-transcribe-3`. Large 4 n'accepte que `reasoning_effort` = low / medium / high (pas « none »),
et refuse `temperature: 0` avec le raisonnement.

## 3. Quiz généré (1 journée, 2026-11-17, `npm run essai-quiz`)
Pipeline testé : sélection de 10 articles (1 appel) puis, par article, génération (effort élevé) + vérification (effort élevé).
Résultat : 10 questions sur 10 passent la citation et la vérification, mais **à relire par l'utilisateur**
(`sorties/2026-11-17/quiz-essai.json`). Défauts relevés par l'agent :
- Un caractère chinois s'est glissé dans une explication (« Ense教学 ») : ajout d'un filtre de caractères latins dans `schema.ts`.
- Q9 (OMS) : la question est ambiguë, le chiffre (11 pays « en bonne voie ») ne répond pas exactement à ce qui est demandé.
  La vérification ne l'a pas vu : il faut une relecture humaine au début.
- Presque toutes les questions sont des chiffres (« combien ») ; mauvais choix parfois absurdes (« 2 000 € », « 199 € »).
  À corriger dans le prompt : varier les types (qui / où / quoi), choix du même ordre de grandeur.
- Sujets parfois peu grand public (leasing social de pompes à chaleur, étude Coface) : la sélection doit privilégier les sujets
  couverts par plusieurs médias (étape 1, regroupement).
- Difficulté non progressive : à imposer au tri (3 faciles, 4 moyennes, 3 difficiles).
- **Coût réel : ≈ 0,29 $ par jour** (89 k jetons en entrée, 108 k en sortie, essentiellement le raisonnement) soit ~9 $/mois,
  contre 1,7 $ prévu. Pistes : effort « medium » ou « low », sélection et légende sur Small 4, un seul appel de vérification.
  À mesurer avant de valider.
- Durée : plusieurs minutes pour 10 questions (appels en série) : à paralléliser.
Seulement 1 journée testée sur les 3 prévues (le flux RSS ne donne que le moment présent) : refaire sur 2 autres jours.

## 4. Voix clonée (`src/voix/voxtral.ts`, `src/voix/controle.ts`)
Voix créée depuis `34 bis Rue Michelet 2.m4a` (14 s, converti en mp3 mono) : identifiant ajouté dans `.env` (`MISTRAL_VOIX_ID`). Les 5 phrases de test sont dans `sorties/test-voix/` : **à écouter et valider par l'utilisateur**.
Contrôle par transcription : fonctionne, mais Voxtral Transcribe écrit « 10 » et « SNCF » : la comparaison doit convertir
chiffres et sigles avant de calculer la fidélité (73 à 100 % sur les tests uniquement à cause de cela).
La doc dit que le modèle suit le ton de l'échantillon : **pas de balises d'émotion nécessaires** (§ 5 du plan à ajuster).

## 5. Remotion « hello world »
Vidéo de 2 min 15, 1080x1920, 30 i/s, 4050 images, flou animé : **rendu en 8 min 18 s sur le PC** (avec d'autres tâches en
parallèle), fichier de 8,4 Mo en CRF 23. Compatible avec le budget GitHub Actions (2 000 min/mois), à re-mesurer avec images et audio.
## 6. Accélération du texte et voix (mise à jour du soir)
- Génération en parallèle + `effortRaisonnement: "medium"` (`config/reglages.ts`) : **10 questions en 82 s** (au lieu de plusieurs minutes),
  22 appels, 41 k jetons en entrée et 37 k en sortie, **≈ 0,107 $/jour (~3,2 $/mois)** au lieu de 0,29 $. 10/10 questions validées.
  Modèle utilisé pour le texte : `mistral-large-latest` (Large 4), tri, génération et vérification.
- Voix : Mistral recommande une référence de **5 à 25 s** (3 s minimum, 30 s maximum, rejeté au-delà), un seul locuteur, sans bruit ni pauses,
  avec le ton voulu pour le rendu. Pro Voice : 30 min à 3 h. Le modèle à utiliser est `voxtral-mini-tts-3-0` (l'alias `-latest` testé
  d'abord n'est peut-être pas la v3) : comparaison dans `sorties/test-voix2/` (`src/voix/comparer.ts`), en attente d'écoute.
## 7. Étape 2 : génération réelle (2026-11-17)
- Sélection par code (pas de LLM) : 6 France / 3 Monde / 1 Insolite, les sujets les plus couverts d'abord, jamais un sujet utilisé depuis moins de 7 jours.
- Défaut trouvé : le regroupement par un LLM sur 200 titres se trompe parfois d'indice (titre de sujet sans rapport avec ses articles) :
  garde-fous en code (`verifierGroupe`, `titreCoherent`), couverts par des tests.
- Le correcteur a bloqué à raison : un effondrement d'immeuble (8 morts, une mineure) et l'enquête sur le PSG (affaire judiciaire en cours).
  Mots-clés sensibles élargis (effondrement, naufrage, blessés, perquisition, témoin assisté…).
- Remplacements en parallèle depuis la réserve. Dernier essai : 10/10, 203 s, 20 appels, ≈ 0,115 $/jour (Large 4 « medium »).
- Défauts restants à surveiller : certains mauvais choix restent faibles (ex. « Miss Univers Cambodge »), peu de questions « pourquoi/comment »,
  et un sujet isolé peut produire une question trop pointue. À relire sur plusieurs jours.