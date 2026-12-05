# Plan TikTok V2 — Style vidéo, mise en scène & mise en production

> **Référence V1 (déjà réalisée)** : tout le socle technique (collecte RSS, regroupement, génération/vérification Mistral Large 4, images Wikimedia/Pixabay, voix clonée Voxtral + lip-sync, mascotte Pigeon 10 poses + 18 accessoires, composition Remotion V1, code d'automatisation GitHub Actions/Discord) est documenté dans [`docs/plan-tiktok.md`](plan-tiktok.md).
>
> Ce document liste **uniquement ce qu'il reste à faire** pour rendre les vidéos beaucoup plus dynamiques, stylées et prêtes à être publiées chaque jour.

---

## 1. Améliorations visuelles & mise en scène (Remotion)

### 1.1 Accroche dynamique qui change chaque jour (#1, #3)
- [x] **Accroches variées générées chaque jour** (en même temps que le quiz dans `quiz.json`, synthétisées par Voxtral — coût quasi nul) :
  - Mistral génère une accroche courte (≤ 10 mots) liée à un sujet marquant du jour ou au ton de l'édition, en tournant entre plusieurs formats (question choc en ouverture, teasing d'un chiffre fou, défi direct, clin d'œil du Pigeon).
  - **Règle stricte** : ne jamais utiliser la formulation *« Tu fais combien ? »* (écartée par l'utilisateur).
- [x] **Impact visuel & sonore dès la frame 1 (#3)** :
  - Texte d'accroche lisible immédiatement (pour les spectateurs sans son).
  - Petit zoom sec + flash papier + son de tampon / froissement au moment où la Une « QUIZ ACTU » se plaque à l'écran.

### 1.2 Rythme, transitions & montée en tension (#7, #9, #10, #12)
- [x] **Pattern interrupts toutes les 3–4 s (#7)** : micro-zooms sur la carte/image, léger rebond du Pigeon, changement subtil de teinte/motif de fond, animations de pastilles.
- [x] **Effet « salle de rédaction » (#9)** : apparition de la question façon machine à écrire / dépêche. *Ajusté le 2026-11-29 : trop rapide (0,5 s quelle que soit la longueur) ; le texte se tape maintenant au rythme de la voix et finit à 80 % de la lecture (`CarteQuiz.tsx`, `PART_LECTURE_FRAPPE`).*
- [x] **Transitions sèches sans temps morts (#10)** : resserrer `video/minutage.ts` pour couper les blancs inutiles entre fin d'explication et question suivante.
- [x] **Montée en tension sur les questions 8 à 10 (#12)** :
  - Badge « QUESTION PIÈGE » ou « NIVEAU EXPERT », teinte de fond plus soutenue, musique légèrement plus tendue/rapide.

### 1.3 Visuels de la carte & Explication Post-it (#16, #19)
- [x] **Animation des images (#16)** :
  - Mouvement Ken Burns (zoom lent ou léger pan) sur toutes les photos pour éviter l'effet diapositive figée.
  - Option « image floutée qui se dévoile » pendant le chrono sur certaines questions où l'image aide sans spoiler.
- [x] **Explication en « Post-it » agrandi (#19)** :
  - Remplacer la petite bulle blanche actuelle par un vrai **post-it papier scotché** (jaune ou couleur douce, légère inclinaison, police beaucoup plus grande et lisible), mis en scène avec le Pigeon.

### 1.4 Le Pigeon vivant, plus grand & partout à l'écran (#23, #24, #26)
- [x] **Pigeon beaucoup plus grand et mobile (#23)** :
  - Agrandir nettement la mascotte (actuellement trop petite en bas à gauche).
  - Varier ses entrées et emplacements selon les questions (exemples : posé sur le post-it d'explication, tête qui dépasse du bord de la carte, un 2ᵉ pigeon qui arrive et pousse le 1ᵉʳ hors champ, arrivée en piqué par le haut, glissade sur le côté).
- [x] **Réactions en direct (#24)** :
  - Utiliser toutes les poses de `video/composants/Pigeon.tsx` : pointe la bonne réponse à la révélation, saute avec confettis sur les moments forts, surpris sur l'insolite, stressé dans les dernières secondes du chrono.
- [x] **Voix & rôle de reporter du Pigeon (#26)** :
  - **Choix validé : Effet « Pigeon reporter »** sur la voix clonée (léger pitch-shift +2 à +3 demi-tons + filtre passe-bande « micro radio / reporter » léger via `ffmpeg`, reste 100 % intelligible).
  - Définir les moments précis où le Pigeon intervient comme **reporter** (fun fact bonus sur la question insolite, avertissement « niveau expert » sur Q8, ou ouverture d'édition spéciale).

### 1.5 Habillage sonore & Édition spéciale (#30, #31)
- [x] **Bruitages salle de rédaction avec parcimonie (#30)** :
  - Sons CC0 subtils (tampon, flash info, glissement de papier) uniquement sur les moments clés (intro, passage niveau difficile, révélation) pour ne pas saturer l'oreille.
- [x] **Mode « Édition Spéciale » (#31)** :
  - Déclenchable automatiquement ou manuellement les jours de grosse actu (hors sujets sensibles/politiques) : bandeau rouge « FLASH INFO », jingle rapide, rythme accéléré.

### 1.6 Outro dynamique & Grille des rangs (#14, #36)
- [x] **Refonte complète de l'outro (#14)** :
  - Remplacer l'écran statique actuel (« TON SCORE ? ») par une vraie scène animée : le Pigeon sort son carnet de notes, affiche le rendez-vous du lendemain + appel vers le site (hors zone sûre basse TikTok).
- [x] **Grille des rangs à l'écran (#36)** :
  - Afficher une mini-échelle fun de rangs de rédaction (ex. 0–3 Stagiaire café, 4–6 Pigiste, 7–9 Grand Reporter, 10/10 Rédac' chef) pour pousser les spectateurs à commenter leur score et leur rang.

### 1.7 Tenues du Pigeon : un look stable, des changements justifiés (validé le 2026-11-29)
Constat : le pigeon changeait de tenue 9 fois sur 10 questions (l'IA proposait 1 à 2 accessoires par question, et chaque question rejouait le « pop » de toutes les pièces, même inchangées).
- [x] **Chapeau fixe** pour toute la vidéo, choisi selon les questions (validé le 2026-11-29) : le chapeau de la **catégorie dominante** (sport → bandeau, tech → casque audio, culture → béret, insolite → chapeau de détective ; à égalité, la première apparue ; les catégories sans chapeau comme France, Monde ou Économie sont sautées). La casquette PRESSE n'est plus qu'un dernier recours. Un événement du calendrier (Noël, Halloween…) garde la priorité ; s'il n'a pas de chapeau (cœur, cocarde…), il occupe la 2ᵉ place et il n'y a plus d'objet ce jour-là. Les chapeaux saisonniers (bonnet de Noël, chapeau de sorcière) ne sont jamais choisis hors de leur événement.
- [ ] *(Piste, non retenue pour l'instant)* Nouveaux chapeaux pour France, Monde et Économie ; chapeau choisi par Mistral pour toute la vidéo ; rotation par jour de la semaine.
- [x] **Objets variables** : au plus 1 objet par question (main, cou ou sol), facultatif, jamais un chapeau. L'IA reçoit la consigne de ne proposer un objet que s'il a un lien évident (liste vide dans le doute).
- [x] **Le chapeau ne change que lors d'un relais** : un nouveau pigeon arrive déjà équipé et en pousse un autre. Règles de `planifierTenues` (`video/tenues.ts`) : au plus 2 relais par vidéo, pas avant la question 3, 3 questions d'écart minimum, uniquement à un changement de catégorie et si le sujet propose un autre chapeau. Jamais de relais les jours d'événement avec chapeau.
- [x] **Plus de « pop » inutile** : seules les pièces qui viennent d'apparaître font leur animation (`accessoiresStables` dans `Pigeon.tsx`).
- [x] **Relais retravaillé** (`video/relais.ts`, `video/composants/RelaisEffets.tsx`) : le nouveau pigeon arrive par la **gauche, la droite, le haut ou le bas** (deux directions différentes dans une même vidéo), avec traits de vitesse, étoile d'impact (« BAM ! », « POUF ! », « ZOUM ! »), écrasement à l'impact, nuages de poussière et réplique en bulle (« Pousse-toi ! », « À moi le micro ! »…). L'ancien pigeon est éjecté dans la direction opposée, en tournoyant ou lancé vers le haut.
- [ ] *(À écouter)* Ajouter un petit bruitage de choc sur le relais (aucun son CC0 adapté dans `assets/sons/` pour l'instant).
- [ ] *(À valider en vidéo complète)* Rythme et lisibilité des relais sur un rendu complet (vérifié seulement sur images fixes).

### 1.8 Prononciation des sigles épelés (examiné le 2026-11-29)
Problème : un sigle avec voyelle (ex. « DALS ») est écrit « D A L S » pour la synthèse, ce qui crée de petites pauses entre les lettres. Les sigles sans voyelle (SNCF, BHV) sont déjà laissés tels quels.
- [x] 8 écritures de « DALS » comparées, puis 16 sigles testés (silences mesurés avec ffmpeg, contrôle par transcription Voxtral). Écrire les lettres collées en phonétique (`déalèsse`) supprime les trous pour NSA, UFC et DALS, mais **fait mal lire** FBI, CIA, EDF, FMI et USA ; les pauses varient aussi d'une génération à l'autre.
- [x] **Décision : laisser l'épellation actuelle** (aucune méthode générale fiable). Les exceptions éventuelles se règlent au cas par cas dans `config/prononciation.ts` (`remplacementsPhonetiques`), comme pour « NSA Net ».
- [ ] *(Piste, non retenue)* Générer 2 à 3 prises pour les phrases à sigle épelé et garder la plus fluide.
- Essais conservés dans `sorties/test-sigles/` (ignoré par git).

### 1.9 Intro « Mur de liège » et Pigeon redessiné (2026-12-05)
- [x] **Intro « Mur de liège »** (`video/composants/IntroMurLiege.tsx`, branchée dans `Quiz.tsx`, composition de studio `IntroMurLiege`) : 6 des 10 questions (la 1 toujours, les autres réparties) sont épinglées en grands polaroïds colorés (bandeau et épingle à la couleur de la catégorie) reliés par un fil rouge de la 1re à la dernière. Liège uniquement (3 teintes chaudes). Tout vient de `donnees.json`. Spoilers par l'image acceptés (décision du 2026-12-05).
- [x] **Intro différente chaque jour** : `choisirVarianteMur(date)` tire de façon déterministe la teinte du liège, la caméra (recul depuis la carte 1 ou plongée sur la carte 1), les cartes pulsent une à une pendant la tenue, l'ordre d'apparition, la forme de l'en-tête et l'inclinaison. Même date = même intro. Test dans `tests/video.test.ts`.
- [x] **Pigeon redessiné** (`Pigeon.tsx`) : dégradés, collier irisé, yeux à iris, squash & stretch, clignements irréguliers, option `decoupePapier`. Absent de l'intro.
- [x] **Accroche d'ouverture** (décision du 2026-12-05) : base « Non, tu n'as pas vraiment suivi l'actu cette semaine. » + relance qui tourne selon la date (5 relances, `src/quiz/accroche.ts`). Plus d'appel Mistral pour l'accroche (`genererAccroche` supprimée), limites passées à 140 caractères / 22 mots. Voix ≈ 6,3 s, donc intro ≈ 6,7 s. Autres hooks proposés gardés pour plus tard : « 10 questions d'actu. Un sans-faute ? Je n'y crois pas. », « Tu suis vraiment l'actu ? Prouve-le au pigeon. », « Moins de 5 sur 10, et tu relis les infos demain. », « La question 8 est vicieuse. Tiens jusqu'au bout. », « Taggue celui qui aura 10 sur 10 sur l'actu du jour. », etc.
- [x] Autres pistes d'intro conservées pour comparaison : `IntroJournal25D.tsx`, `IntrosPropositions.tsx` (rotative, dépêche, grille, chrono), `IntroCafe3D.tsx`.
- [ ] À valider en vidéo complète : rythme, son de tampon, lisibilité des titres (22 px) ; piste : intro plus longue ou titres mis en avant un à un.
---

## 2. Restant à faire du plan V1 (pipeline & mise en production)

### 2.1 Validations & finitions locales
- [ ] **Choix du son de fin de chrono** : écouter et choisir parmi les 8 candidats dans `assets/sons/fin-candidats/`.
- [ ] **Validation voix + vidéo complète** : réécouter les phrases corrigées (`preparerTexteOral`) et valider un rendu complet après les améliorations visuelles.
- [ ] **Validation visuelle du Pigeon** : valider les planches `Poses` et `PriseEnMain` dans Remotion Studio.
- [ ] **Sécurité compte Mistral** (utilisateur) : vérifier l'opt-out d'entraînement et le plafond de dépense.
- [ ] *(Facultatif)* **Phrases fixes enregistrées à la vraie voix** (`voix/phrases/README.md`, 8 à 22 phrases).
- [ ] *(Facultatif)* **Rebondissement d'un sujet** (règle des 7 jours dans `src/quiz/selection.ts`).

### 2.2 Automatisation & Mise en production (Étape 7)
- [x] Projet Supabase `quizz-actu` actif (vérifié le 2026-11-29).
- [x] Colonne `questions.credit_image` déjà présente dans la base (vérifiée le 2026-11-29).
- [x] Configurer `DISCORD_BOT_TOKEN` et `DISCORD_SALON_ID` dans `.env` et dans les secrets GitHub Actions ; `ADRESSE_SITE` dans `.env` et comme **variable** de dépôt (le workflow la lit via `vars.`, pas `secrets.`).
- [x] Lancer un premier test réel complet de `npm run quotidien` (collecte → rendu → Supabase Storage → Discord). *Lancé par l'utilisateur le 2026-11-29 : images et `publie_le` bien enregistrés dans Supabase. À confirmer : le rendu vidéo et l'envoi Discord.*
- [ ] Lancement quotidien par **cron-job.org** (POST `workflow_dispatch` à 6 h Paris, token GitHub fine-grained limité à « Actions » sur ce dépôt, à renouveler à son expiration) et vérifier **7 jours d'affilée sans intervention**. Le `schedule` GitHub a été retiré le 2026-12-02 (lancements retardés de plusieurs heures ou jamais partis du 29/11 au 01/12) ; pour mettre en pause, désactiver le job sur cron-job.org.

### 2.3 Publication TikTok (Étape 9)
- [ ] Vérifier les licences finales (musique, polices, crédits Wikimedia/Pixabay) et figer le nom de la chaîne.
- [ ] Créer / configurer le compte TikTok et activer systématiquement l'étiquette « Contenu généré par IA » (voix clonée).
- [ ] Mettre en place la routine de publication matinale (~30 s depuis Discord).

---

## 3. Pistes futures (pas prioritaires, à tester plus tard)

- **Formats alternatifs** (pour varier ou tester l'algorithme) :
  - *Vrai ou Faux express* (5 affirmations en 30–45 s).
  - *Le chiffre du jour* (deviner un nombre exact, fort potentiel de commentaires).
  - *Trouve l'intrus* (4 faits d'actu, 1 seul faux).
  - *Devine le pays* (zoom sur une carte SVG Natural Earth).
  - *Récap du dimanche* (les 10 meilleures questions de la semaine).
- **Multi-plateformes** : publication du même MP4 sur YouTube Shorts et Instagram Reels, et envoi en brouillon TikTok par API (`video.upload`).
- **Interaction site ↔ TikTok** : les joueurs du site pourraient gagner de quoi influencer la vidéo (ex. choisir une question du prochain quiz, voter pour un sujet, être cités dans la vidéo). Détail, prérequis (base de données, modération) et garde-fous : voir `docs/plan-site-v2.md`, § 5. Côté vidéo, cela suppose un point d'entrée dans `src/quiz/selection.ts` et une mention du joueur dans la mise en scène.
- **Changer de voix un jour, donc de modèle TTS** : la voix actuelle (Voxtral TTS, clonée depuis `voix/reference/`) n'est pas définitive. Si on change de voix ou de fournisseur, il faudra revoir ensemble `src/voix/` (synthèse, contrôle Voxtral Transcribe, effet pigeon, prononciation des sigles), refaire la bibliothèque de phrases fixes (`voix/phrases/`), régler à nouveau le volume et le minutage, et respecter la règle de licence (aucun modèle non commercial en production). À isoler derrière une interface unique avant de basculer.
- **Gros refactor du code** : le code a beaucoup grandi par essais successifs. Prévoir un nettoyage de fond : passer en `legacy` (ou supprimer) les anciennes intros (`IntroJournal25D`, `IntrosPropositions`, `IntroCafe3D`, `ProtosIntro3D`) et `PigeonAncien`, dédoublonner `src/voix/` (`audio.ts` / `audio-quiz.ts`, `texte-oral.ts` / `textes.ts`), alléger `video/index.tsx` et `video/composants/Pigeon.tsx`, ranger les scripts de `prototypes/`. À faire avec les tests verts avant et après, en gardant un commit de rollback.
- **Couverture dédiée** générée automatiquement pour homogénéiser la grille du profil TikTok.
