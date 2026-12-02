# Plan du projet : Quiz Actu (TikTok automatisé) — V1 (Socle terminé)

> **Statut : V1 terminée (archive de référence).**
> Ce document conserve l'architecture, les décisions, les coûts et les pièges découverts lors de la construction du socle V1.
> **Toutes les tâches restantes et les nouvelles améliorations vidéo/production sont désormais suivies dans [`docs/plan-tiktok-v2.md`](plan-tiktok-v2.md).**

Objectif : chaque jour, sans intervention, produire une vidéo TikTok verticale (1080x1920) de **10 questions à 4 choix** sur
l'actualité des dernières 24 h. Elle est lue par ma voix clonée, avec une mascotte animée, un fond lié
à chaque question et un chrono visuel et sonore.

Dernière mise à jour : 2026-11-28. Étapes 0, 1 et 2 faites (sauf validations facultatives), étape 3 faite (charte « papier coloré » validée),
étape 4 faite côté code, étape 6 codée (reste à tester : clé Mistral valide et clé Pixabay). Audio mis à jour le 2026-11-28 : musique douce `chill-wave.mp3` (Kevin MacLeod, CC BY 4.0) avec ducking automatique pendant la voix, accélération voix ×1,2 (`atempo`), et correctifs `texte-oral.ts` (ordinaux romains, heures, décennies, sigles sans tirets, `&`). Suivi détaillé : § 12 bis.

---

## 0. Pour la session qui reprend le projet

- Lire ce plan (surtout ce § 0 et le suivi § 12 bis), puis `AGENTS.md`. Le plan est la référence : le tenir à jour à chaque décision.
  Résultats des essais, coûts et défauts connus : `docs/faisabilite.md`. Ne jamais afficher la valeur des clés du `.env`.

### État au 2026-11-20

**Fait et fonctionnel** (tout est en TypeScript, `npm test` = 74 tests OK, `npm run typecheck` OK, 3 commits sur `main`, rien de poussé sur GitHub) :
- Collecte RSS → `sorties/AAAA-MM-JJ/articles.json` + table Supabase `articles` : `npm run collecter`.
- Regroupement en sujets (Small 4, ≈ 0,005 $/jour) : `npm run regrouper`.
- Génération du quiz (Large 4, effort « medium », ≈ 0,12 à 0,18 $/jour, 200 à 450 s) : `npx tsx --env-file=.env src/quiz/generer.ts [--forcer] [--sans-base]`
  (avec `npm run generer`, PowerShell avale les flags). Écrit `quiz.json` et Supabase (`videos`, `questions`, `sujets.derniere_utilisation`).
  Garde-fous : citation vérifiée par le code, correcteur séparé, pas de sujet sensible ni **politique** (aucune personnalité nommée), 7 jours sans répétition.
- Voix du jour : `npm run audio` (Voxtral TTS 3, ma voix clonée `MISTRAL_VOIX_ID`, balise `[emotion=excited]`, contrôle par transcription,
  assemblage ffmpeg avec `atempo=1.2` réglable via `reglages.voix.vitesse`). Les clips déjà valides sont réutilisés (cache dans `sorties/AAAA-MM-JJ/tts/`).
- Vidéo : `npm run preparer-video` puis `npx tsx src/video/rendre.ts` (ou `... rendre.ts still N` pour une image). Chrono **3 s**, **musique douce activée**
  (`chill-wave.mp3`, `vibing-over-venus.mp3` en réserve ; ducking automatique `volume: 0.06` / `volumeParole: 0.025` + fondus entrée/sortie), débit 1500k (≈ 33 Mo pour 2 min 46 ; limite Supabase 50 Mo), rendu ≈ 7 à 10 min sur le PC.
- Style de la vidéo : **« papier coloré »** (fond crème, carte blanche à bordure noire, ombre dure, carte jaune derrière, couleur de catégorie en accent, inclinaisons aléatoires, glissement entre les questions ; ideo/styles-carte.ts). Le néon violet a été refusé (« fait IA »).
- Mascotte en bas à gauche : **provisoire** (rond jaune animé ; le pigeon est en cours de dessin, étape 5). 
px tsx src/video/rendre.ts muet produit ideo-muette.mp4 sans aucun son.
- Images de la carte (étape 6) : 
pm run images → Wikimedia, sinon Pixabay élargi, sinon mascotte de la catégorie (jamais de « ? »). preparer-video lit images.json. **Jamais testé en réel** : la clé Mistral a été refusée (HTTP 401) le 2026-11-20 sans changement du .env (à régénérer par l''utilisateur) et il n''y a pas de clé Pixabay.
- Sons : `tic`, `tic-aigu`, `ding` (CC0) ; fin de chrono = `fin.wav` provisoire (« popup »), 8 candidats dans `assets/sons/fin-candidats/`.

**Interrompu le 2026-11-18** : l''utilisateur a arrêté la régénération audio + rendu. Le `video.mp4` présent dans `sorties/2026-11-17/` est l''ancien rendu
et contient des défauts de voix déjà corrigés dans le code mais **pas encore regénérés** : « Question six » lu à l''anglaise, « dix » mal prononcé dans l''intro,
« 1 milliard » à la place de « un » (question 1), « NSA Net » mal épelé. Corrections faites : ordinaux (« Première question. »… « Dixième et dernière question ! »),
intro sans chiffre, « les années 1950 » → « années cinquante », réécriture phonétique de « NSA Net » (`config/prononciation.ts`).
**Pour reprendre** : `npm run audio` → `npm run preparer-video` → `npx tsx src/video/rendre.ts`, puis faire écouter/regarder à l''utilisateur
(vérifier surtout les « N-ième question », l''intro, `q3-reponse` NSA Net, `q4` Essilor-Luxottica, `q8` CE-25A, `q2` Tsonga). Pour un nouveau jour :
`collecter` → `regrouper` → `generer` → `audio` → `preparer-video` → `rendre`.

**À valider par l''utilisateur** : voix après corrections, première vidéo complète, quiz du 2026-11-17 (relecture), choix du son de fin de chrono.
**Facultatif, à reprendre à la fin** : quiz valide 10 jours de suite, test de Small 4 pour le tri/la légende, enregistrement des phrases fixes
(`voix/phrases/README.md`, au minimum 8 phrases ; tout est généré par Mistral en attendant).

**Pas encore fait** : étape 5 (mascotte), 6 (images : Wikimedia, Pixabay, cartes), 7 (automatisation GitHub Actions, Supabase Storage, Discord, légende),
8 (site Next.js), 9 (publication). Comptes/clés manquants : Pixabay, dépôt GitHub privé, token Discord et salon (le token est en clair dans `Other/Appel` :
ne jamais le recopier), compte TikTok. Opt-out de l''entraînement et plafond de dépense Mistral : à vérifier par l''utilisateur.

### Pièges découverts
- Mistral Large 4 : `reasoning_effort` ∈ low/medium/high (pas « none »), pas de `temperature: 0`, pas de `pattern` regex dans le schéma JSON envoyé.
- Erreurs 500 ponctuelles de Mistral : reprises automatiques dans `src/lib/mistral.ts`.
- Une phrase très courte (« Question six. ») envoyée seule à la synthèse peut être lue à l''anglaise ou de travers : toujours des mots français autour, pas de chiffre isolé.
- PowerShell : `Copy-Item` avec `[...]` dans le nom → utiliser `-LiteralPath` ; `Set-Content -Encoding UTF8` ajoute un BOM (éviter pour JSON/TS).
- Supabase : « Automatically expose new tables » est décoché, donc les `grant` à `service_role` du bas de `supabase/schema.sql` sont indispensables.
- BFM (flux RSS) coupe la connexion à Node ; 20 Minutes et Numerama exigent un User-Agent court et des en-têtes `Accept`.
- Le projet Remotion importe `config/` et `video/` hors `tsconfig` NodeNext : le tsconfig est en `Bundler` avec `jsx: react-jsx`.

---
## 1. Décisions (validées le 2026-11-17)

| Sujet | Choix | Pourquoi |
|---|---|---|
| Langage | **TypeScript (Node 22) partout**, pas de Python | Même stack que les sites (`cheerio`, Supabase, Vitest). Texte et voix passent par l'API Mistral (SDK `@mistralai/mistralai`). |
| Collecte | **Flux RSS** des médias + lecture de la page de l'article si besoin | Les flux RSS sont faits pour être repris : plus stables que du scraping HTML, et légalement plus sûrs. |
| Questions | **Mistral Large 4**, sortie structurée (schéma `zod`), **citation vérifiée par le code** + **2ᵉ passe de vérification** | Remplace le `re.search(r'{.*}')` de l'ancien projet. Voir « Modèle de texte » ci-dessous. |
| Stockage | **Supabase** (gratuit, région Paris `eu-west-3`) | Déjà maîtrisé. Fonctionne aussi depuis GitHub Actions. Le passage quotidien évite la mise en pause du projet gratuit. |
| Montage | **Remotion** (vidéo écrite en React) | Animations précises (chrono, mascotte, transitions) beaucoup plus simples qu'avec MoviePy. Gratuit pour un particulier. |
| Voix | **Voxtral TTS 3** (API Mistral) avec ma voix clonée + phrases fixes enregistrées | Voir § 5. Rapide, expressif, usage commercial autorisé ; XTTS (`my-voice.py`) l'interdit. |
| Actualité | **Vue de France** : par vidéo, 5–6 questions France, 3 Monde (grands sujets seulement), 1 Insolite | Public francophone ; quotas dans `config/reglages.ts`, ajustés selon les statistiques. Pas d'actu trop locale. |
| Exécution | Développement (étapes 0 à 6) : **sur le PC**, commandes lancées à la main. Automatisation (étape 7) : **GitHub Actions** lancé par cron-job.org (dépôt public, runners gratuits) | Le PC peut rester éteint. Tout passe par des API, seul le rendu Remotion est lourd (~10 min/jour en pratique). |
| Livraison | **Bot Discord existant** (celui de `Other/Appel`, appelé par l'API REST) dans un salon privé : lien de téléchargement de la vidéo (stockage Supabase) + légende + hashtags + alertes | Publication publique automatique impossible sans audit TikTok (voir § 9). Bot déjà créé et déjà sur le serveur. |
| Site | **Site du quiz du jour** (Next.js sur Vercel) | Voir § 9 bis. |
| Coût visé | **~2 à 3 €/mois** (tout chez Mistral) | Tout le reste est gratuit ou local. Détail ci-dessous. |

### Coûts estimés (tarifs relevés le 2026-11-17)
Volume texte par jour : regroupement et sélection (~300 titres + chapôs), génération des 10 questions, vérification, légende.
Environ **50 000 jetons en entrée et 10 000 en sortie** (un peu plus avec le raisonnement), soit ~1,5 M en entrée et ~0,3 à 0,5 M
en sortie par mois.

| Usage | Modèle | Prix | Coût par mois |
|---|---|---|---|
| Texte (tout) | Mistral Large 4 | 0,70 $ / 2,10 $ par M de jetons | ~1,70 $ |
| Voix | Voxtral TTS 3 | 13 $ / M de caractères | ~0,80 $ |
| Contrôle de la voix | Voxtral Mini Transcribe 3 | 0,0035 $ / min | ~0,01 $ |

Pour limiter les coûts : n'envoyer que titres et chapôs pour le tri (texte complet seulement pour les 10 sujets retenus), API batch
de Mistral (-50 %, pas besoin de temps réel), cache des consignes fixes, nombre maximal d'appels et de régénérations par jour dans
`config/reglages.ts`, et **plafond de dépense** réglé sur le compte Mistral (protège d'une boucle infinie).
Les noms des modèles sont dans `config/reglages.ts` pour en changer sans toucher au code (ex. Mistral Small 4, 5 fois moins cher,
pour le tri et la légende si le coût devient un sujet).

### Modèle de texte : Mistral Large 4
Choisi pour : le taux d'invention le plus bas des modèles comparés (25 à 28 % sur AA-Omniscience, contre 34 % pour Claude Haiku 5.5
et 79 % pour GPT-6 Luna), très bon en français, un seul compte et une seule clé avec la voix, coût négligeable (~1,70 $/mois).
Réflexion réglable (effort moyen ou élevé), sorties structurées, très grand contexte.
Point d'attention : sa fidélité aux documents fournis n'a pas été mesurée publiquement. La relecture de l'étape 0 et de l'étape 2
sert à le vérifier.

Parades contre les erreurs :
1. **Citation obligatoire** : pour chaque question, le modèle recopie la phrase exacte de l'article qui prouve la bonne réponse.
   Le code vérifie qu'elle existe bien dans le texte source. Sinon, la question est régénérée. Contrôle gratuit et fiable.
2. **Sortie structurée** + schéma `zod` : 4 choix exactement, une seule bonne réponse, longueur maximale de la question.
   Les contraintes sont vérifiées par le code, pas confiées au modèle.
3. **Réflexion activée** (effort élevé) pour la génération et la vérification. Faible ou désactivée pour le tri et la légende.
4. **Vérification dans un appel séparé** : le correcteur ne voit que l'article et la question, sans le raisonnement de l'auteur.
   Il vérifie que la bonne réponse est juste et que les 3 autres sont fausses.
5. Option si des erreurs passent encore : **vérification croisée** par un modèle d'un autre fournisseur (ex. Claude Haiku 5.5,
   ~0,30 $/mois), qui ne fait pas les mêmes erreurs que l'auteur.

---

## 2. Ce qu'on reprend des anciens projets

### `Other/Tiktok/` (ancien générateur)
| Élément | Décision |
|---|---|
| `Quizz-Generator/musique/` (5 morceaux NCS) | **À reprendre** comme musique de fond (volume bas). Vérifier les conditions NCS pour TikTok et créditer en description. |
| Polices `Super Cartoon.ttf`, `Roboto` | **Roboto à reprendre** (licence OFL). `Super Cartoon` : licence à vérifier (souvent « usage personnel uniquement »). |
| Principe prompt → JSON | **L'idée est gardée**, mais réécrite avec des sorties structurées et un schéma. |
| Recherche d'images Google (`create_background_google`) | **Abandonnée** : l'API Google Custom Search est fermée aux nouveaux comptes et s'arrête le 1ᵉʳ janvier 2027. |
| `video_satisfaisante/` (Subway Surfers, Minecraft…) | **Abandonnée** : contenus protégés, et sans rapport avec un quiz d'actu. |
| HeyGen, OpenAI TTS, DALL-E, MoviePy, notebooks | **Abandonnés** : payants, limités, ou remplacés par mieux. |

### `ML-AI/Noe-voice/`
| Élément | Décision |
|---|---|
| `my-voice.py` (XTTS v2) | Très bonne qualité en français, mais **licence non commerciale** (CPML). Coqui a fermé en 2024 : impossible d'acheter une licence. À garder seulement pour comparer pendant les tests. |
| `Train-with-my-voice.ipynb` (Real-Time-Voice-Cloning) | **Abandonné** : modèle anglais uniquement, ancien et de qualité faible. Il ne tourne que sous Colab. |
| Venv Python 3.10 `my_voice_env` | Plus utile : la voix passe par l'API Mistral. |
| Enregistrement de référence (`clean_voice.wav`) | **Absent** : à enregistrer (voir § 5). |

### `Site-internet/` (conventions reprises)
- Code, messages et noms en **français**, commentaires rares (seulement le « pourquoi »).
- `AGENTS.md` qui liste les pièges propres à chaque source, et `docs/plan-tiktok.md` comme feuille de route.
- Un `lib/http.ts` commun (repris de `manga-reader`) : User-Agent, délai maximal, nouvelles tentatives, pause minimale par site, `Retry-After`.
- Sources configurées dans un fichier de config, jamais en dur dans le code.
- Tests **sans réseau** sur des flux et pages sauvegardés (`tests/fixtures/`), avec Vitest.
- Supabase : RLS activée sur toutes les tables, la clé `service_role` uniquement côté script, `.env` jamais commité.

---

## 3. Déroulé quotidien (pipeline)

Une commande unique, `npm run quotidien`, enchaîne les étapes. Chaque étape écrit son résultat dans `sorties/AAAA-MM-JJ/`.
En cas d'échec, on reprend à l'étape qui a planté sans tout refaire.

```
06:00  1. collecter      flux RSS (~10 sources) -> articles des dernières 24 h            -> Supabase.articles
       2. regrouper      même événement couvert par plusieurs médias = 1 sujet           -> Supabase.sujets
                         (plus il y a de sources, plus le sujet est important)
       3. sélectionner   10 sujets : importants, catégories variées, jamais déjà utilisés,
                         sans sujets sensibles (voir § 8)
       4. générer        LLM -> 10 questions (question, 4 choix, bonne réponse, explication
                         courte, catégorie, difficulté, mots-clés d'image)                -> quiz.json
       5. vérifier       2ᵉ appel LLM : réponse présente dans l'article source ? un seul
                         bon choix ? choix plausibles ? sinon on régénère la question
       6. visuels        1 image par question (cascade du § 6)                           -> images/
       7. voix           textes à lire -> fichiers .wav + durées mesurées                -> audio/
       8. montage        Remotion : calcul du minutage à partir des durées audio         -> video.mp4
       9. publier        légende + hashtags (sources et crédits d'images retirés de la légende, voir `legendeAvecSources`) ; vidéo dans Supabase Storage ;
                         message Discord avec le lien                                     -> legende.txt
      10. archiver       questions et vidéo marquées « utilisées » dans Supabase ; rapport
```

### Sources RSS de départ (à tester en phase 0)
Généralistes : franceinfo, Le Monde, 20 Minutes, Le Parisien, Ouest-France, Libération, BFM.
Thématiques (pour varier) : L'Équipe (sport), Numerama / Frandroid (tech), France Culture ou Télérama (culture), et une source « insolite ».
Seuls le **titre, le chapô et le lien** sont utilisés, et le texte de l'article n'est jamais republié : les faits ne sont pas protégés, le texte l'est.

---

## 4. Anti-répétition (stockage)

Tables Supabase (`supabase/schema.sql`) :
- `articles` : url (unique), source, titre, chapô, date de publication, catégorie, `hash_titre`.
- `sujets` : un événement, avec une clé courte donnée par le LLM (ex. `budget-2027-vote-assemblee`), les articles liés,
  le nombre de sources et la date de première apparition.
- `questions` : sujet, texte, choix, bonne réponse, explication, image, `date_utilisation`.
- `videos` : date, chemin ou lien, légende, statut (générée / envoyée / publiée), et plus tard les statistiques.
- `questions.publie_le` : heure de mise en ligne, à partir de laquelle le site affiche le quiz (§ 9 bis).

Règles :
1. Un article déjà vu (même URL) est ignoré.
2. Deux titres trop proches (similarité `pg_trgm`) sont rattachés au même sujet.
3. Un sujet déjà utilisé ne revient pas avant **7 jours**, sauf s'il connaît un vrai rebondissement (nouvel article d'au moins 3 sources).
4. Le prompt du LLM contient la liste des sujets des 7 derniers jours, avec l'interdiction de les reprendre.

Volume : environ 300 articles par jour en métadonnées seulement, ce qui reste très loin des 500 Mo du palier gratuit.
Vidéos : déposées dans **Supabase Storage** (bucket privé, palier gratuit 1 Go, fichiers ≤ 50 Mo) le temps de les télécharger,
puis **supprimées après 7 jours** (~40 Mo × 7 ≈ 300 Mo maximum). Le lien envoyé sur Discord est un lien signé qui expire.

---

## 5. Voix

### Choix : Voxtral TTS 3 (Mistral, sorti le 2026-10-20)
- Clonage de ma voix dès quelques secondes d'audio, sans entraînement : on enregistre la voix une fois (`voices.create`, avec une
  durée de conservation jusqu'à 365 jours) puis on l'appelle par son `voice_id`.
- Français, 34 balises d'émotion (`[emotion=…]`) et 2 de rythme : idéal pour un ton d'animateur de jeu.
- API en ligne : quelques secondes par phrase, le PC ne calcule rien. Usage commercial autorisé.
- Coût : 13 $ / million de caractères, soit **< 1 €/mois** pour ~2 000 caractères/jour.
- Mon échantillon de voix est envoyé à Mistral : **désactiver l'entraînement sur mes données** (« opt-out ») dans les réglages du compte.

Options écartées (comparées en novembre 2026) : Chatterbox Multilingual (gratuit et local, mais français moyen et 15 à 40 min de
calcul par jour sur le PC), XTTS v2 (`my-voice.py`, interdit en usage commercial), Kokoro et edge-tts (pas de clonage).

### Stratégie : voix hybride
1. **Phrases fixes enregistrées avec ma vraie voix**, une fois pour toutes : l'intro, « Question 1 » à « Question 10 »,
   « Réponse A/B/C/D ! », 5 à 10 variantes de réactions (« Facile ! », « Celle-là était piégeuse… ») et l'outro.
   Rendu 100 % naturel et aucun coût.
2. **Phrases variables** (texte des questions, bonne réponse) : Voxtral avec ma voix clonée.
3. **En cas de panne** de l'API : nouvelles tentatives espacées, puis alerte Discord (la vidéo du jour est relancée plus tard).

### Pour que la voix ne fasse pas robot
- **L'échantillon de référence compte plus que le modèle** : le clone copie le ton, le rythme, l'émotion et le micro. Enregistrer
  30 à 60 s avec le ton voulu (présentateur de jeu dynamique), intonation variée, pièce calme, en `.wav` mono, dans
  `voix/reference/` (fichier ignoré par git). Si le résultat déçoit : le clonage « Pro Voice » de Mistral (30 min à 3 h d'audio).
- **Écrire pour l'oral** : phrases courtes, ponctuation qui guide l'intonation, nombres et sigles écrits comme ils se disent
  (« deux mille vingt-sept », « la S-N-C-F »). Une étape `preparerTexteOral()` s'en charge avant la synthèse.
- **Émotion** : balises Voxtral choisies selon le moment (enthousiaste à l'intro, suspense avant la réponse…).
- **Contrôle automatique** : retranscrire chaque phrase avec Voxtral Transcribe (~0,004 $/min), rejeter les mots avalés ou inventés
  et régénérer.
- **Mixage** : normalisation du volume, légère compression, musique de fond discrète. Les petits défauts passent inaperçus.

TikTok : une voix clonée est un contenu généré par IA. Il faut activer l'étiquette « Contenu généré par IA » à la publication.

---

## 6. Image de chaque question

L'image s'affiche **nette dans la zone d'image de la carte** (style « papier coloré », § 12 bis). Il n'y a plus de fond plein écran flouté
ni de « ? » : il y a toujours une image.

**Cascade décidée le 2026-11-20** (`src/visuels/`, `npm run images`) :
1. **Wikipédia / Wikimedia Commons** : un appel Small 4 donne, pour chaque question, le sujet à illustrer (titre de page Wikipédia, présent dans
   l'énoncé), un mot-clé anglais précis et un mot général. On prend l'image principale de la page (fr puis en) si la licence est libre
   (domaine public, CC0, CC BY, CC BY-SA ; jamais NC ni ND) et si le titre de la page correspond au sujet. Pas de SVG.
2. **Pixabay « élargi »** (clé gratuite `PIXABAY_API_KEY`, compte sur pixabay.com/api/docs ; remplace Pexels, qui ne délivre plus
   de clés depuis novembre 2026 ; licence Pixabay : usage commercial autorisé, crédit facultatif mais affiché quand même) : mot-clé précis, puis mot général, puis mot de la catégorie
   (`reglages.images.motCleCategorie`).
3. **Mascotte dans une pose liée à la catégorie**, sur la couleur de la catégorie (`video/composants/MascotteDeCategorie.tsx`).
   Provisoire : `pigeon.svg` (défaut) et `pigeon-casquette.svg` (culture, insolite), vraies poses à l'étape 5.

**Garde-fou central : l'image ne doit jamais donner la réponse.** Le sujet et les mots-clés ne peuvent être ni la bonne réponse ni aucun des 4 choix
(consigne au modèle, puis `revelerReponse` dans `src/visuels/regles.ts`, testé). Pas de personnalité politique.

Sorties : `sorties/AAAA-MM-JJ/images/qN.jpg` et `images.json` (source, auteur, licence, crédit prêt à coller). Les **crédits sont affichés sur le site** ; ils ne sont plus dans la légende TikTok (réglage `legendeAvecSources: false`, à passer à `true` pour les remettre,
voir la licence CC BY des images Wikimedia), pas dans la vidéo. Essai à la main : image libre trouvée pour Arthur Fils, Drone, Jensen Huang, Londres ; rien pour James Bond,
National Security Agency, Anthropic (logos ou images non libres), d'où la cascade.
Autres pistes :
- **Carte animée** pour les questions géographiques : un fond de carte SVG du monde (Natural Earth, domaine public) qui zoome sur le pays.
- **Photo de l'article (`og:image`)** : la plus pertinente, mais ce sont des photos d'agence (AFP, Reuters) protégées. **Déconseillé.**
- **Illustration générée par IA** dans le style de la mascotte : cohérent visuellement, mais **jamais de personne réelle** (risque de deepfake).
- **Mode « devine l'image »** (bonus) : l'image démarre floue et se dévoile pendant le chrono.

---

## 7. Mascotte

### Proposition de design
Un petit personnage rond et simple, dans un style animé « flat » avec contours épais. Par exemple un **micro de reporter**
avec de grands yeux, des petits bras et une carte « PRESSE » glissée dans un chapeau. Deux à trois couleurs vives, lisibles
en petit sur un téléphone. Le nom est à trouver (ex. « Flash », « Scoop », « Toto l'Info »).

### Concept retenu (2026-11-19) : « Pigeon »
Pigeon voyageur reporter rond, gris-bleu, avec sacoche rouge « PRESSE » en bandoulière et journal roulé. Concept généré avec ChatGPT
(planche de 5 idées, puis le pigeon seul dans `idée/`). Première version SVG : `assets/mascotte/pigeon.svg` (pose « montre du doigt »,
groupes nommés : `aile-gauche`, `corps`, `tete`, `bec-haut`, `bec-bas`, `oeil-*`, `bras-avant`, `aile-droite`, `sacoche`, `journal`, `pattes`,
et points d'accroche `accroche-*`). Variante « casquette » (pose « réfléchit », casquette PRESSE, sacoche à poignée, venue de Dreamina) :
`assets/mascotte/pigeon-casquette.svg`, mêmes noms de groupes (+ `casquette`). Choix entre les deux variantes à faire. **Calques et 10 poses faits (2026-11-27)** : `video/composants/Pigeon.tsx` reprend les calques de `pigeon.svg` en JSX (pivots par partie : ailes, bras, tête, bec, yeux, sourcils), une table `REGLAGES` par pose, animations (respiration, clignement, coucou, saut + confettis, tremblement + goutte) et prop `ouverture` (0 à 1) pour le bec. Poses « penche » (haut du corps incliné, pattes au sol) et « renverse » (tête en bas, balancier). Aile droite : base arrondie, pivot dans le corps et « épaule » (corps redessiné par-dessus la jointure) pour qu'elle ne paraisse jamais décrochée ; angles bornés par `LIMITES`. Planche de contrôle : composition « Poses » du studio. La casquette deviendra un accessoire. Reste à faire : bouche pilotée par le volume, tenues.

### Fabrication
Dessin en **SVG découpé en calques** (corps, yeux, paupières, bouche, bras gauche, bras droit, accessoire). Remotion peut alors
animer chaque partie : clignements, respiration, rebond, bouche qui suit le volume de la voix. Un concept peut être produit
d'abord en image (générateur d'images), puis redessiné proprement en SVG.

### Poses et animations
| Pose | Moment de la vidéo |
|---|---|
| Salut (bras levé, sourire) | Intro et outro |
| Parle (bouche fermée / mi-ouverte / ouverte, pilotée par le volume audio) | Lecture de la question |
| Réfléchit (main au menton, yeux en l'air) | Début du chrono |
| Stressé (goutte de sueur, tremblement) | 3 dernières secondes |
| Montre du doigt (vers la bonne réponse) | Révélation |
| Content / fête (saut, confettis) | Après la révélation, question facile |
| Surpris (yeux ronds) | Catégorie « Insolite », question piège |
| Neutre (respiration, clignements) | Par défaut, tout le temps |

### Tenues et accessoires
Principe : **une tenue de base fixe** (l'identité de la mascotte), à laquelle on ajoute des **accessoires accrochés au squelette**.
Chaque accessoire est un groupe SVG fixé à un point d'accroche (`tete`, `cou`, `torse`, `mainGauche`, `mainDroite`, `dos`), avec
un plan (devant ou derrière le bras). Il suit automatiquement les mouvements de la partie du corps : **dessiné une seule fois,
il marche dans les 8 poses**. Les costumes qui changent la silhouette (combinaison, robe) demandent une version par pose : à éviter.

Choix automatique (`config/tenues.ts`), par ordre de priorité :
1. **Événement du calendrier** (toute la vidéo) : bonnet de Noël, Halloween, Nouvel An, 14 juillet, grandes compétitions
   (Coupe du monde, JO), rentrée, Saint-Valentin.
2. **Catégorie de la question** (accessoire qui change à chaque question, avec un petit « pop ») : Sport (sifflet, bandeau),
   Monde (globe, valise), Tech (casque VR, lunettes), Culture (béret, pellicule), Insolite (loupe, chapeau de détective),
   Économie (calculatrice, billets), Météo (ciré, parapluie). Politique : uniquement des accessoires neutres (cravate, micro),
   jamais de couleurs de parti.
3. Sinon, tenue de base.

Fait (2026-11-28) : 18 accessoires (dont `casquette`, `parapluie` météo et `casque-astronaute`), événements à date variable (Euro 2028, JO 2028/2030). L'événement et la question/catégorie se combinent (l'événement d'abord), au plus 2 pièces et jamais deux au même point d'accroche. Pas d'accessoire « politique » : la catégorie n'existe pas (règle de contenu). Les accessoires apparaissent avec un « pop » au début de chaque question.
- **Choix des accessoires par Mistral selon la question** : intégré dans `src/quiz/schema.ts` (liste fermée `LISTE_ACCESSOIRES` validée par `zod`) et `src/quiz/generation.ts`, propagé par `src/video/preparer.ts` vers `choisirTenue()` (`video/tenues.ts`) avec repli automatique sur la catégorie si vide/invalide.
- **Prise en main des objets tenus** (`video/composants/Accessoires.tsx`) : `loupe`, `globe`, `crayon`, `coeur` et `parapluie` ont leur point de prise à `(0, 0)` et prolongent l'aile droite (`rotate(-20)`). Planche de contrôle dédiée : composition « PriseEnMain » (`video/PlanchePoses.tsx`) déclinée sur `salut`, `content`, `reflechit` et `renverse`.

Garde-fous : au maximum 1 ou 2 accessoires à la fois, ne jamais cacher les yeux ni la bouche, rester dans le même style (contours,
palette). Idée d'engagement pour plus tard : faire voter les abonnés pour la tenue de la semaine.

Ordre de travail : prévoir les points d'accroche **dès la création du squelette** (peu coûteux maintenant, pénible à ajouter après),
sortir la V1 avec la tenue de base seule, puis ajouter les accessoires de catégorie, puis ceux du calendrier.

---

## 8. Montage d'une vidéo

### Minutage cible
| Bloc | Durée |
|---|---|
| Accroche : « 10 questions sur l'actu d'aujourd'hui. Tu fais combien ? » + date | 3 s |
| Par question : annonce « Question 3/10 » + catégorie | 1 s |
| Lecture de la question (voix), choix A/B/C/D qui apparaissent un par un | 4 à 6 s |
| Chrono | **3 s** (réglable, `dureeChronoSecondes` ; décidé le 2026-11-17, 5 s au départ) |
| Révélation : bonne réponse en vert, les autres grisées, voix « Réponse B ! » + une ligne d'explication | 2,5 s |
| Outro : « Dis ton score en commentaire, rendez-vous demain ! » | 4 s |
| **Total** | **≈ 2 min 15**, au-delà d'1 min, donc éligible au programme de rémunération TikTok |

### Chrono (image + son)
- Un **anneau** qui se vide autour d'un gros chiffre (5, 4, 3…), qui passe du vert à l'orange puis au rouge.
  Il grossit légèrement à chaque seconde et tremble sur les 3 dernières.
- **Son** : un tic à chaque seconde, plus aigu et plus fort sur les 3 dernières (avec un battement de cœur qui accélère),
  puis un buzzer à zéro et un « ding » à la révélation.
- Sons **CC0** (SpritePilot, détail dans `assets/sons/README.md`) : aucun droit à gérer. Le « bong » de fin reste généré par code (`src/audio/sons.ts`).

### Éléments permanents
- Barre de progression en haut, en 10 segments, qui se remplissent.
- Badge de catégorie coloré.
- Texte gros, police lisible, contour noir. Respecter les **zones sûres TikTok** : rien d'important dans les 20 % du bas
  (légende) ni sur la bande droite (boutons).
- Musique de fond à faible volume, baissée automatiquement pendant la voix.
- Difficulté progressive : questions 1 à 3 faciles, 4 à 7 moyennes, 8 à 10 difficiles. « Seuls 10 % trouvent la dernière ! »

---

## 9. Publication

Ce que permet TikTok (vérifié en novembre 2026) :
- **Publication directe par API** : tant que l'application n'est pas auditée par TikTok, les vidéos sont **privées uniquement**
  (`SELF_ONLY`), et le compte doit lui-même être privé. L'audit est réservé aux applications « pour le grand public », pas aux outils
  personnels. **Ce n'est pas réaliste pour ce projet.**
- **Envoi en brouillon** (`video.upload`, mode « inbox ») : la vidéo arrive dans les notifications TikTok, et il reste un tap pour publier.
  Une validation de l'application par TikTok est nécessaire pour obtenir ce droit (procédure à tester).

Choix retenu en 2 temps :
1. **V1** : chaque matin, un message Discord (bot existant, salon privé) contient le lien de téléchargement de la vidéo, la légende
   et les hashtags. Sur le téléphone : ouvrir le lien, enregistrer la vidéo, publier sur TikTok en collant la légende et en
   activant l'étiquette IA (~30 s). Une pièce jointe Discord est limitée à 10 Mo sans Nitro : la vidéo passe donc par un lien
   (Supabase Storage). Rendu à ~2,5 Mbit/s (≈ 40 Mo pour 2 min 15, sous la limite de 50 Mo par fichier de Supabase gratuit).
2. **V2** : envoi en brouillon TikTok par API, plus publication sur **YouTube Shorts** et **Instagram Reels**
   (le même mp4 marche partout, durée inférieure à 3 min).

---

## 9 bis. Site web : le quiz du jour (décidé le 2026-11-17)

Un site où l'on retrouve chaque jour les 10 questions de la vidéo et où l'on peut y jouer soi-même. Lien dans la bio TikTok.

### Fonctionnalités
- **Quiz du jour jouable** : mêmes questions, mêmes images et même chrono que la vidéo, score à la fin.
- **Partage du score** façon Wordle : « Quiz Actu du 17 novembre : 8/10 🟩🟩🟥🟩… », à coller en commentaire TikTok ou à envoyer.
- **Après la réponse** : l'explication et le lien vers l'article source (crédibilité, trafic renvoyé aux médias).
- **Archives** : tous les quiz passés, par date (et par catégorie plus tard).
- **Série de jours joués** et meilleur score, gardés dans le navigateur (`localStorage`) : pas de compte au début.
- **Mascotte** sur le site, mêmes tenues que dans la vidéo.
- Plus tard : classement du jour, connexion Google (Supabase Auth, comme les autres sites), notification « le quiz du jour est en ligne ».
- **Feuille de route dédiée à l'interactivité du site** (identité sans compte, Garde-robe du Pigeon, Boosters « Cartes Scoop » & Album, Duel 1v1 par lien) : voir `docs/plan-site.md`.

### Règles
- Le quiz apparaît sur le site **à l'heure de publication de la vidéo**, pas avant : le pipeline enregistre l'heure de mise en ligne
  (`questions.publie_le`), et le site n'affiche que les quiz déjà publiés.
- Crédits des images (Wikimedia, Pixabay) affichés sous chaque image du site ; plus dans la légende TikTok par défaut (`legendeAvecSources`). Sources de chaque question en lien.
- Mêmes garde-fous que la vidéo : le site n'affiche que les questions validées par le pipeline.

### Technique (conventions de `Site-internet/AGENTS.md`)
- **Next.js sur Vercel**, région Paris (`vercel.json` avec `"regions": ["cdg1"]`), dans `site/` à l'intérieur de ce projet
  (même schéma Supabase et mêmes types que le pipeline).
- **Même projet Supabase** que le pipeline. Pas de connexion au début : le navigateur ne parle jamais à Supabase, les pages
  lisent les données côté serveur avec la clé serveur. RLS activée sur toutes les tables.
- **Pages statiques regénérées** à chaque nouveau quiz : rapide, et quasi rien ne consomme le quota Vercel gratuit.
- Le score est calculé dans le navigateur : rien à stocker côté serveur au début.
- Adresse : un sous-domaine du domaine perso déjà utilisé (ex. `quiz.leyhuelic.fr`), à confirmer.
- Le déploiement sur Vercel et toute écriture dans Supabase demandent mon accord (règles des CLI de `Site-internet/AGENTS.md`).

---

## 10. Garde-fous (important pour l'actu)

- **Sujets exclus** automatiquement : décès, attentats, victimes, faits divers violents, mineurs, et **affaires judiciaires en cours
  avec des personnes non condamnées** (présomption d'innocence : risque de diffamation).
- **Neutralité politique** : questions factuelles uniquement (qui, quoi, où, combien), jamais d'opinion.
- **Vérification** : la bonne réponse doit apparaître dans le texte source, et les mauvais choix doivent être plausibles mais clairement faux.
- **Sources** listées dans la description de la vidéo.
- **Validation humaine en option** : Discord envoie un lien vers une page privée du site (protégée) qui affiche les 10 questions
  avec des boutons « OK » / « Refaire ». Sans réponse dans les X heures, on continue (mode 100 % automatique).
- **Fraîcheur** : uniquement des articles des dernières 24 h (ou 48 h le lundi).

---

## 11. Structure cible du dossier

```
Quiz-Actu/
  AGENTS.md  README.md  .gitignore  .env.example
  .github/workflows/quotidien.yml   workflow GitHub Actions, lancé par cron-job.org (étape 7) ; clés dans les secrets du dépôt
  docs/plan-tiktok.md
  config/
    sources.ts            flux RSS, catégorie et poids de chaque source
    reglages.ts           nombre de questions, durée du chrono, voix, couleurs
  src/
    lib/http.ts           fetch commun (repris de manga-reader)
    lib/supabase.ts       client serveur (clé service_role, script local / CI uniquement)
    lib/mistral.ts        client Mistral unique : texte (Large 4), voix (Voxtral), transcription ; plafond d'appels par jour,
                          noms des modèles lus dans config/reglages.ts
    collecte/             rss.ts, articles.ts
    quiz/                 regroupement.ts, selection.ts, generation.ts, verification.ts, schema.ts (zod), filtres.ts
    visuels/              sources.ts (Wikimedia, Pixabay), regles.ts (licences, anti-réponse), images-quiz.ts
    voix/                 texte-oral.ts, voxtral.ts (synthèse + contrôle par transcription), durees.ts
    publication/          discord.ts (bot, API REST), stockage.ts (dépôt, lien signé, purge à 7 jours), legende.ts
    quotidien.ts          orchestrateur (reprise sur erreur)
  video/                  projet Remotion
    Quiz.tsx              composition principale (1080x1920, 30 i/s)
    composants/           Intro, Question, Choix, Chrono, Revelation, Fond, Mascotte, BarreProgression, Outro
  voix/
    reference/            échantillon de ma voix (ignoré par git)
    phrases/              phrases fixes enregistrées
  assets/
    mascotte/             SVG en calques
    sons/                 tic, buzzer, ding (générés)
    musique/              morceaux NCS repris
    polices/
  supabase/schema.sql
  site/                   site Next.js du quiz du jour (§ 9 bis), avec son vercel.json
  tests/                  Vitest, fixtures RSS/HTML, réseau interdit
  sorties/AAAA-MM-JJ/     (ignoré) articles.json, quiz.json, images/, audio/, video.mp4, legende.txt
```

Variables d'environnement (noms seulement) : `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `MISTRAL_API_KEY`, `MISTRAL_VOIX_ID`,
`PIXABAY_API_KEY`, `DISCORD_BOT_TOKEN`, `DISCORD_SALON_ID`. En local dans `.env` ; sur GitHub Actions dans les secrets du dépôt.

### Discord : reprendre le bot de `Other/Appel`
- `Other/Appel/Lancer_appel.py` et `Présence.py` utilisent un bot Discord (`discord.py`) qui envoie un message dans un salon
  (`client.get_channel(<id>)` puis `channel.send(...)`). On reprend **le même bot**, mais :
  - en TypeScript, **sans librairie ni connexion permanente** : un simple `POST https://discord.com/api/v10/channels/{DISCORD_SALON_ID}/messages`
    avec l'en-tête `Authorization: Bot {DISCORD_BOT_TOKEN}` (adapté à GitHub Actions, qui s'arrête après chaque exécution) ;
  - **token dans `.env` / secrets GitHub**, jamais dans le code (dans `Other/Appel`, il est écrit en clair : ne pas le recopier) ;
  - dans un **salon privé dédié** au quiz (nouvel identifiant de salon), pas celui des notifications d'appel.
- Pièce jointe limitée à 10 Mo sans Nitro : la vidéo passe par un lien signé (Supabase Storage), le message contient la légende.
- Pas de boutons Discord (ils demandent un bot connecté en permanence) : la validation des questions passe par le site (§ 10).

---

## 12. Étapes

| Étape | Contenu | Critère de fin |
|---|---|---|
| **0. Faisabilité** | Tester 10 flux RSS (lesquels répondent, fréquence, contenu des chapôs). Générer avec Mistral Large 4 les quiz de 3 journées d'actualité et les faire relire à l'utilisateur (erreurs, qualité des mauvais choix, français), en mesurant le coût réel. Cloner la voix avec Voxtral TTS 3 dès que l'enregistrement est déposé et faire écouter 5 phrases de quiz. Remotion « hello world » 1080x1920 (temps de rendu sur le PC). | Tableau de résultats dans `docs/faisabilite.md` et décisions confirmées |
| **1. Collecte + stockage** | RSS → Supabase, dédoublonnage, regroupement en sujets, tests sur fixtures | Une commande remplit la base avec les sujets du jour sans doublon |
| **2. Génération du quiz** | Sélection, prompts, schéma, vérification, filtres sensibles | `quiz.json` valide 10 jours de suite, relu à la main |
| **3. Vidéo V1** | Remotion : questions, choix, chrono (image + son), révélation, barre de progression. Voix provisoire (voix Voxtral prédéfinie), mascotte provisoire | Une vidéo complète regardable |
| **4. Voix** | Enregistrement des phrases fixes et de la référence, voix clonée Voxtral, contrôle par transcription, synchronisation sur les durées réelles | La vidéo parle avec ma voix |
| **5. Mascotte** | Concept, SVG en calques, 8 poses, synchro bouche/volume | La mascotte réagit à chaque phase |
| **6. Images** | Wikimedia, Pixabay élargi, mascotte de catégorie | Une image pertinente pour au moins 8 questions sur 10 |
| **7. Automatisation** | `npm run quotidien`, reprise sur erreur, journaux, workflow GitHub Actions (lancé chaque nuit par cron-job.org), vidéo dans Supabase Storage, message et alertes Discord | 7 jours de suite sans intervention, PC éteint |
| **8. Site web** | Quiz du jour jouable, partage du score, archives, série de jours ; déploiement Vercel | Le quiz du jour est jouable sur le site à l'heure de la vidéo |
| **9. Publication + extensions** | Brouillon TikTok par API, YouTube Shorts, Reels, statistiques | Selon les résultats |

---

## 12 bis. Suivi d'avancement (mis à jour le 2026-11-17)

### Étape 0. Faisabilité
- [x] Flux RSS testés (11 sur 12 OK, BFM retiré)
- [x] Clé Mistral fonctionnelle (Large 4 accessible)
- [x] Quiz généré sur 1 journée (10/10 valides, 82 s, ≈ 0,11 $/jour)
- [ ] Relecture de ce quiz par l'utilisateur (`sorties/2026-11-17/quiz-essai.json`)
- [ ] Quiz sur 2 autres journées (le flux RSS ne donne que le jour même)
- [x] Voix clonée créée (Voxtral TTS 3) et 5 phrases testées ; 3 variantes retenues (A-excited, A-excited-expr2, C-neutre)
- [ ] Choix définitif de la variante de voix (étape 4)
- [x] Remotion « hello world » 1080x1920 : rendu 8 min 18 s
- [x] `docs/faisabilite.md` rédigé
- [ ] Opt-out de l'entraînement sur mes données chez Mistral (à vérifier par l'utilisateur)
- [ ] Plafond de dépense Mistral (à vérifier par l'utilisateur)
- [ ] Retirer `OPENAI_API_KEY` / `ANTHROPIC_API_KEY` (déjà absentes du `.env` actuel)

### Étape 1. Collecte + stockage
- [x] Projet Supabase `quizz-actu` créé, clé du `.env` valide, schéma appliqué avec les `grant` pour `service_role`
- [x] Analyse RSS + tests sur fixtures (`src/collecte/rss.ts`, `tests/`)
- [x] Collecte, normalisation d'URL, dédoublonnage, filtre 24 h → `sorties/AAAA-MM-JJ/articles.json`
- [x] Écriture des articles dans Supabase (dédoublonnage par URL, `src/collecte/stockage.ts`) : 203 articles, 2ᵉ passage = 0 nouveau
- [x] Regroupement en sujets (`src/quiz/regroupement.ts`, un appel Small 4 ≈ 0,005 $/jour : clé, titre, catégorie du sujet, nombre de sources, rattachement aux sujets des 7 derniers jours). Remplace `pg_trgm`, moins fiable entre médias. 1ᵉʳ essai : 203 articles → 148 sujets dont 18 multi-sources
- [x] Règle des 7 jours à la sélection (`sujets.derniere_utilisation`, `src/quiz/selection.ts`). Pas encore : le « rebondissement » d'un sujet déjà utilisé
- [ ] Une commande unique `collecter` + `regrouper` (aujourd'hui deux commandes : `npm run collecter`, `npm run regrouper`)

### Étape 2. Génération du quiz
- [x] Prototype : sélection, génération avec citation vérifiée par le code, vérification séparée (`src/quiz/essai.ts`), schéma `zod`, filtre de sujets sensibles
- [x] Prompts améliorés : types de questions tournants (combien / qui / où / quoi / quand / lequel), mauvais choix plausibles et jamais en suite régulière, aucun repère temporel relatif, difficulté 3 faciles / 4 moyennes / 3 difficiles (`src/quiz/generation.ts`)
- [x] Sélection basée sur le regroupement, sans LLM : sujets les plus couverts d'abord, quotas 6 / 3 / 1, max 2 par catégorie France, sujets sensibles ou périmés écartés, 12 sujets de réserve (`src/quiz/selection.ts`)
- [x] Génération réelle : `npx tsx --env-file=.env src/quiz/generer.ts` (`npm run generer`) → `sorties/AAAA-MM-JJ/quiz.json` + Supabase (`videos`, `questions`, `sujets.derniere_utilisation`). Reprise : ne fait rien si `quiz.json` existe (`--forcer`, `--sans-base`). Remplacement des sujets refusés par la réserve, correcteur séparé (réponse juste, autres choix faux, neutre, ambiguïté, sujet sensible)
- [ ] *(facultatif, à reprendre à la fin)* `quiz.json` valide 10 jours de suite, relu à la main (1ᵉʳ quiz du 2026-11-17 généré : 10/10, 203 s, ≈ 0,115 $ ; à relire par l'utilisateur)
- [ ] *(facultatif, à reprendre à la fin)* Tester `src/quiz/generer.ts` avec Small 4 pour le tri/la légende (coût) et comparer la qualité
- [x] Légende, hashtags et sources de la vidéo (`src/publication/legende.ts`, étape 7)

### Étape 3. Vidéo V1
- [x] Sons du chrono : `tic`, `tic-aigu`, `ding` (CC0)
- [ ] Son de fin de chrono (8 candidats dans `assets/sons/fin-candidats/`, choix à faire)
- [x] Composition Remotion (`video/`) : intro, 10 questions (carte, choix A-D un par un, chrono en anneau vert/orange/rouge avec tics, révélation en vert + bulle d'explication), barre de progression, outro, musique NCS à 10 %, mascotte provisoire (rond animé). Minutage calculé à partir des durées audio (`video/minutage.ts`, testé). Commandes : `npm run audio` (voix du jour), `npm run preparer-video`, `npx tsx src/video/rendre.ts [still N]`
- [x] Charte visuelle : **« papier coloré »** validée le 2026-11-19 (fond crème, carte blanche à bordure noire et ombre dure, carte jaune derrière, zone d'image + « ? » en repli, couleur de catégorie en accent, inclinaisons aléatoires modérées, glissement entre les questions). Le néon violet faisait « IA » et a été abandonné. Réglages dans `video/styles-carte.ts`.
- [ ] Première vidéo complète validée (rendu lancé le 2026-11-17)

### Étape 4. Voix
- [x] Clonage Voxtral + synthèse + contrôle par transcription (`src/voix/`)
- [x] Comparaison de la transcription qui convertit chiffres et sigles, tolère les graphies proches des noms propres, seuil 85 % (70 % pour un clip de 4 mots ou moins)
- [x] `preparerTexteOral()` : nombres, pourcentages, décimaux, euros, km, ordinaux, siècles romains, heures, sigles épelés (`config/prononciation.ts` pour les exceptions et les réécritures phonétiques)
- [ ] *(facultatif, à reprendre à la fin ; en attendant tout est généré par Mistral)* Enregistrement des phrases fixes par l'utilisateur : au minimum intro, outro, « Réponse A/B/C/D » et « Dixième et dernière question ! » (8 phrases) si des défauts persistent sur les phrases courtes, sinon les 22. Détail (liste et conseils : `voix/phrases/README.md`, `npm run phrases`) ; le code les utilise dès qu'elles existent, sinon voix clonée
- [x] Synchronisation sur les durées réelles (assemblage ffmpeg, silences rognés, volume égalisé, durée mesurée, minutage recalculé)

### Étapes 5 à 9
- [x] 5. Mascotte : [x] concept « Pigeon » choisi, [x] 1ʳᵉ version SVG (`assets/mascotte/pigeon.svg`), [x] calques et 10 poses (`video/composants/Pigeon.tsx`), [x] bouche/volume (`src/video/volume.ts` : volume par image calculé par ffmpeg dans `preparer-video`, champ `volumes` des audios, lu par `ouvertureBec`), [x] tenues (`config/tenues.ts`, `video/tenues.ts`, 18 dessins dans `video/composants/Accessoires.tsx`, prise en main corrigée + planche « PriseEnMain », choix par Mistral selon la question avec repli catégorie). Reste : validation visuelle des planches par l'utilisateur.
- [x] 6. Images de la carte (code fait le 2026-11-20, à tester avec une clé Mistral valide). **Cascade décidée** : 1. Wikipédia/Wikimedia (licences libres, jamais la réponse) ; 2. Pixabay « élargi » (mot-clé précis, puis mot général, puis mot de la catégorie dans `reglages.images`) ; 3. **mascotte dans une pose liée à la catégorie** sur la couleur de la catégorie (pas de « ? »). `npm run images` écrit `sorties/AAAA-MM-JJ/images/` et `images.json` (crédits pour la légende). Poses : `video/composants/MascotteDeCategorie.tsx` choisit une pose et les accessoires de la catégorie (`Pigeon.tsx`). Testé en réel le 2026-11-27 sur le quiz du 2026-11-19 : 10/10 illustrées (5 Wikimedia, 5 Pixabay). Reste : crédits dans la légende (étape 7)
- [ ] 7. Automatisation : **code fait le 2026-11-28** — `npm run quotidien` (`src/quotidien.ts`) enchaîne collecter → regrouper → generer → images → audio → preparer → rendre → publier, date fixée une fois en heure de Paris (`QUIZ_DATE`), reprise grâce à `sorties/AAAA-MM-JJ/etapes.json` (`--depuis=etape` pour forcer), alerte Discord en cas d'échec, arrêt si le quiz du jour est déjà envoyé. `npm run publier` (`src/publication/`) : images dans le bucket public `images` (URL + crédit dans `questions`), vidéo dans le bucket privé `videos` + lien signé 7 jours, `legende.txt` (accroche « alors, ça te fait combien sur N ? », lien du site, hashtags de `reglages.publication` ; sources et crédits d'images retirés par défaut, `legendeAvecSources: true` pour les remettre), `questions.publie_le` = 08:00 Paris, statut « envoyee » réservé avant l'envoi (pas de doublon), 2 messages Discord (lien, puis légende à copier), purge des vidéos de plus de 7 jours. GitHub Actions : `.github/workflows/quotidien.yml` (déclenchement `workflow_dispatch` seul, lancé chaque jour à 6 h Paris par cron-job.org via l'API GitHub, le `schedule` GitHub étant trop peu fiable ; reprise après échec grâce au cache de `sorties/` du jour). Reste (utilisateur) : surveiller 7 jours d'affilée sans intervention. Fait : Supabase réactivé, bot/salon Discord et secrets du dépôt, variable de dépôt `ADRESSE_SITE` (https://quizz-actu.vercel.app/), premier test réel réussi sur GitHub Actions le 2026-11-29
- [ ] 8. Site web du quiz du jour (Next.js 16, `site/`) : **code fait le 2026-11-27** — accueil (dernier quiz publié), `/quiz/AAAA-MM-JJ`, `/archives`, jeu dans le navigateur (chrono `reglages.site.dureeChronoSecondes` = 15 s car pas de voix, explication + lien source, score, partage façon Wordle, série et meilleur score en `localStorage`), lecture serveur seulement (`site/lib/donnees.ts`, `server-only`, clé `service_role`, jamais dans le navigateur), pages régénérées toutes les 5 min, `vercel.json` en `cdg1`. Développement sans base : `SITE_EXEMPLE=chemin/quiz.json npm run dev` (ou `SITE_APERCU_NON_PUBLIES=1` pour voir les quiz non publiés). Reste : remplir `questions.publie_le` et l'URL des images hébergées (étape 7) ; colonne `credit_image` à ajouter au schéma (accord requis) ; mascotte animée avec tenues (aujourd'hui `pigeon.svg` fixe) ; projet Vercel (dossier racine `site`, variables `SUPABASE_URL` et `SUPABASE_SERVICE_ROLE_KEY`), sous-domaine et déploiement (accord requis). Le projet Supabase `quizz-actu` est **en pause** (inactif) au 2026-11-27 : à réactiver depuis le tableau de bord.
- [ ] 9. Publication TikTok et extensions

## 13. Idées en plus

- **Rendez-vous fixe** : le « Quiz Actu du 16 novembre » publié chaque jour à la même heure, pour créer une habitude.
- **Récap du dimanche** : les 10 meilleures questions de la semaine. Pourquoi pas un récap du mois aussi.
- **Formats alternatifs** pour varier : Vrai/Faux express, « le chiffre du jour » (trouver le bon nombre), « devine l'image floutée »,
  « qui a dit ça ? » (citation).
- **Engagement** : « Écris ton score en commentaire », un commentaire épinglé avec les sources, et une question bonus dont la réponse
  arrive dans la vidéo du lendemain.
- **Site web** : retenu, voir § 9 bis.
- **Éditions thématiques** : sport, tech, ou une édition anglaise avec la même chaîne de production (Voxtral parle plus de 35 langues, et ma voix clonée peut parler anglais).
- **Boucle d'amélioration** : récupérer les statistiques de chaque vidéo (vues, rétention) et favoriser les catégories qui marchent.
- **Couverture** : générer l'image de couverture (mascotte + « 10 questions » + date) pour que le profil soit homogène.

---

## 14. Points de vigilance

- **Erreurs factuelles** : c'est le risque n° 1 pour la crédibilité. La vérification et la validation optionnelle sont indispensables au début.
- **Rendu sur CPU** : le temps de rendu Remotion est à mesurer en phase 0 sur le PC, puis sur GitHub Actions (2 vCPU pour un dépôt
  privé). Un rendu de 2 min 15 en 1080p peut prendre 5 à 20 min ; vérifier qu'on reste sous les 2 000 min/mois gratuites.
- **Un seul fournisseur (Mistral)** pour le texte et la voix : en cas de panne, la vidéo est relancée plus tard. Surveiller les
  changements de prix et de modèles (noms des modèles dans `config/reglages.ts`).
- **Flux RSS** : certains médias les suppriment ou les tronquent. Le test quotidien de chaque source va dans le rapport.
- **Supabase gratuit** : le projet est mis en pause après 7 jours sans activité (le passage quotidien l'évite).
- **Licences** : musique NCS, police Super Cartoon, crédits Wikimedia et Pixabay, à vérifier avant la première publication.
- **Étiquette IA TikTok** à activer (voix clonée).

---

## 15. Ce que je dois faire ou valider moi-même

Tout le reste (code, tests, prompts, montage, site) est fait par l'agent.

### À fournir (l'agent ne peut pas le faire)
| Quoi | Pour quelle étape |
|---|---|
| `MISTRAL_API_KEY` dans `.env` (✅ fait le 2026-11-17) ; plafond de dépense réglé ; entraînement sur mes données désactivé chez Mistral | 0 |
| Enregistrement de référence de ma voix (30 à 60 s, `.wav`, ton d'animateur) | 0 |
| Projet Supabase gratuit (région Paris) et ses clés dans `.env` ; accord pour appliquer le schéma | 1 |
| Enregistrement des ~25 phrases fixes (liste fournie par l'agent) | 4 |
| Bot Discord de `Other/Appel` : token régénéré (il est en clair dans le code d'Appel) dans `DISCORD_BOT_TOKEN`, salon privé créé pour le quiz et son identifiant dans `DISCORD_SALON_ID` | 7 |
| Dépôt GitHub (public) pour le projet ; accord pour y ajouter les secrets | 7 |
| Clé Pixabay (gratuite) | 6 |
| Compte TikTok (nom de la chaîne) | 7 |
| Accord pour le déploiement Vercel et le sous-domaine du site | 8 |

### À valider (décisions de goût ou de risque)
| Quoi | Quand |
|---|---|
| Ma voix clonée : ressemblance et naturel | 0 |
| Modèle de texte : relecture des quiz générés par Mistral Large 4 sur 3 journées | 0 |
| Qualité des questions : relecture de quelques jours de quiz avant d'automatiser | 2 |
| Charte visuelle de la vidéo : couleurs, polices, disposition, chrono | 3 |
| Première vidéo complète | 3 |
| **Mascotte** : concept, nom, puis les poses et accessoires | 5 |
| Design du site | 8 |
| Licences : musique NCS, polices, crédits d'images | avant la 1ʳᵉ publication |
| Nom de la chaîne et du site | avant la 1ʳᵉ publication |
