# Plan Site V2 — Refonte UX/UI, Cartes TCG, Modes de jeu & Mise en ligne

> **Référence V1 (déjà réalisée)** : le socle Next.js 16 (quiz jouable, partage Wordle, profil local `localStorage` + transfert `QA1.`, Garde-robe du Pigeon 2.5D, Duel 1v1 par lien, Boosters & Album, Mon Deck) est documenté dans [`docs/plan-site.md`](plan-site.md).
>
> Ce document liste **uniquement ce qu'il reste à faire** pour transformer le site en une expérience vraiment belle, fluide, cohérente avec la vidéo et addictive (en restant 100 % sans compte / `localStorage` pour l'instant).

---

## 1. Refonte UX/UI & Identité visuelle (#49, #50 + refonte globale)

### 1.1 Cohérence totale avec la vidéo (#49)
- [x] **Typographie & charte unifiées** : charger la police **Roboto** (Medium, Bold, Black) sur le site (comme dans `video/theme.ts`) et harmoniser les couleurs/ombres « papier coloré » (fond crème `#f4ead5`, bordures encre franches, carte secondaire jaune).
- [x] **Refonte de la mise en page PC (#50)** :
  - Passer d'une colonne étroite centrée (720 px) à une vraie mise en page **2 colonnes sur bureau** (carte de jeu principale à gauche, panneau compagnon Pigeon / série / défi à droite), tout en gardant un rendu mobile impeccable.

### 1.2 Nettoyage UX des pages existantes (priorité haute)
- [x] **Audit complet & refonte de chaque page avec itérations Playwright** (captures bureau + mobile à chaque étape) :
  - **Règle d'or** : **1 action principale claire par écran**, jamais de boutons collés ou redondants, espacements généreux, hiérarchie visuelle propre.
  - **`/deck` (Mon Deck)** : corriger les boutons collés, afficher les emplacements du deck façon *emplacements de deck TCG* (slots visuels vides/remplis), barre d'action claire en bas ou en en-tête épuré.
  - **`/album` (Album)** : simplifier les filtres (moins de blocs empilés), vue classeur / grille aérée, modale propre au clic sur une carte (au lieu d'un gros bloc qui pousse toute la page).
  - **`/pigeon` (Mon Pigeon)** : épurer les contrôles pour mettre la cabine 2.5D et les accessoires au premier plan.
  - **Navigation** : header plus propre et lisible (avec indicateur de page active + pastille discrète si nouveau déblocage ou deck prêt).

### 1.3 Refonte complète des Cartes Scoop — Style TCG (priorité haute)
- [x] **Abandonner le design actuel** (jugé trop basique / « boîte CSS ») et créer un **vrai composant de carte TCG** inspiré de *Pokémon TCG* et *Wiki Master* :
  - **Ratio carte à collectionner** (ex. `5 / 7` ou `2.5 / 3.5`), cadre travaillé avec double bordure, illustration cadrée comme un visuel de carte, cartouche de titre + catégorie, zone « Fait / Scoop » façon texte d'effet de carte, pied de carte avec date, numéro d'édition (`#2811-03`) et symbole de rareté.
  - **Différenciation visuelle forte par rareté** :
    - *Commune* : papier kraft / bordure encre sobre.
    - *Peu commune* : bordure métallique douce / teinte catégorie.
    - *Rare* : cadre doré texturé + badge étoile.
    - *Épique* : cadre violet/magenta profond + brillance subtile.
    - *Holo* : effet foil/prisme dynamique (inspiré de `idée/image.png`, adapté en version premium) qui réagit au mouvement de la souris / inclinaison.
  - Réutiliser ce même composant partout : ouverture du **Booster**, **Album**, **Mon Deck** et modale d'inspection.

---

## 2. Accueil & Expérience de jeu (#45, #47, #51, #52, #53, #54, #56, #58)

### 2.1 Accueil vivant (#45, #47)
- [x] **Aperçu sans spoiler du quiz du jour (#45)** :
  - Afficher les catégories / thèmes réels du quiz du jour (qui changent chaque jour, ex. pastilles colorées « 3 France · 2 Monde · 2 Tech · 1 Insolite… ») pour donner envie de lancer la partie immédiatement.
- [x] **Pigeon interactif et plus grand (#47, #51)** :
  - Agrandir le Pigeon sur l'accueil et en jeu.
  - Ses yeux suivent le curseur de la souris et il réagit au survol du bouton « Jouer » (petit coucou / enthousiasme).

### 2.2 Modes de jeu : Normal vs Survie (#51, #58)
- [x] **Choix exclusif du mode sur le quiz du jour uniquement (#58)** :
  - Sur le **quiz du jour**, le joueur choisit **soit Normal, soit Survie** avant de lancer (verrouillé pour cette date, car le mode impacte les cartes/récompenses obtenables). Les archives restent librement jouables en mode normal.
  - **Mode Normal** : choix du rythme — **Chrono 6 s** (rythme dynamique proche vidéo), **Normal 15 s**, ou **Zen** (sans chrono) (#51).
  - **Mode Survie (#58)** : 1 erreur = fin de partie immédiate, avec récompense/badge spécifique (ou bonus de rareté de cartes) si réussi sans faute.

### 2.3 Sensations pendant le quiz (#51, #52, #53, #54, #56)
- [x] **Chrono en anneau SVG (#52)** : reprendre le même anneau vert → orange → rouge que la vidéo au lieu d'un simple texte « 15 s ».
- [x] **Transitions glissées entre les cartes (#53)** : animation de carte qui sort/entre entre chaque question, comme dans la vidéo.
- [x] **Explication façon Post-it (#51)** : après chaque réponse, afficher l'explication sur un post-it stylé à côté du Pigeon (agrandi) + lien vers l'article source.
- [x] **Feedback mesuré (#54)** : tampons subtils « BON ! » / « RATÉ ! » et confettis sobres sur un 10/10 (sans surcharger ni ralentir le jeu).
- [x] **Raccourcis clavier sur PC (#56)** : touches `1`–`4` (ou `A`–`D`) pour répondre et `Entrée` / `Espace` pour passer à la question suivante.

---

## 3. Rétention, Calendrier & PWA (#66, #70)

### 3.1 Calendrier de série & Récompenses de régularité (#66)
- [x] **Calendrier visuel propre des jours joués** (type heatmap / grille mensuelle) :
  - Affiche les jours joués, les scores et les séries en cours.
  - **Paliers et patterns de récompenses** : jouer N jours d'affilée (ex. 3 j, 7 j, 14 j, 30 j) ou compléter une semaine entière débloque des **cartes spéciales / accessoires exclusifs** (ex. casquette « Rédac' chef » à 7 jours). *(Les « quiz spéciaux » débloqués par série sont gardés pour les pistes futures.)*

### 3.2 Site installable — PWA (#70)
- [x] **Configuration PWA complète** : `manifest.webmanifest`, icônes Pigeon en plusieurs tailles, couleurs de thème crème/encre, et support basique hors ligne / écran d'accueil sur téléphone.

---

## 4. Restant à faire du plan V1 (Mise en ligne & Infra)

- [x] Projet Supabase `quizz-actu` actif (vérifié le 2026-11-29).
- [x] `questions.publie_le` et URLs d'images hébergées alimentés par un premier `npm run quotidien` réel (vérifié le 2026-11-29 sur le quiz du jour).
- [x] Colonne `credit_image` présente dans la base (vérifiée le 2026-11-29, rien à appliquer).
- [x] Projet Vercel déjà raccordé au dossier `site/` (confirmé par l'utilisateur).
- [x] Région Vercel `cdg1` confirmée par l'utilisateur (2026-11-29).
- [x] Vérifier sur Vercel les variables `SUPABASE_URL` et `SUPABASE_SERVICE_ROLE_KEY` et le sous-domaine, puis déployer les changements V2 (accord requis avant tout déploiement).

---

## 5. Pistes futures (quand le site aura du trafic / avec BDD)

- **Interaction site ↔ TikTok (boucle d'audience)** : permettre aux joueurs du site d'influencer les vidéos TikTok, par exemple en gagnant le droit de **proposer ou choisir une question du prochain quiz** (récompense de série, d'un 10/10 ou d'une carte rare). Autres pistes dans la même idée : vote entre 2 ou 3 sujets pour le lendemain, question bonus de la vidéo dont la réponse se joue sur le site, « question du jour proposée par @pseudo » citée dans la vidéo.
  - Nécessite une base de données côté serveur (propositions, votes, pseudos) et une **modération avant toute diffusion**, en plus de la chaîne de vérification existante : citation vérifiée dans l'article, correcteur séparé, aucune politique, aucun décès ni sujet judiciaire. Le choix du joueur doit orienter le sujet, pas contourner les garde-fous.
  - À décider plus tard : comment le choix du joueur entre dans la sélection du pipeline (`src/quiz/selection.ts`) sans casser les quotas de catégories.
- **Quiz spéciaux débloqués par série (#66)** : quiz bonus thématiques ou « Best-of » débloqués après N jours d'affilée.
- **Archives en « Unes » de journaux (#67)** : grille visuelle de couvertures de journaux par date.
- **Comptes & Synchronisation (Phase 4)** : connexion Google via Supabase Auth + migration transparente du `localStorage`.
- **Fonctions sociales serveur** : classement quotidien, pourcentage de bonnes réponses de la communauté par question, échanges de cartes anti-triche.

