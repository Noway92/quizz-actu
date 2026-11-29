# Plan du site web : Quiz Actu (`site/`) — V1 (Phases 1 à 3 terminées)

> **Statut : V1 terminée (archive de référence).**
> Les phases 1 (Profil local + Garde-robe), 2 (Duel par lien) et 3 (Boosters & Album) décrites ici sont **déjà implémentées**.
> **La suite (refonte UX/UI, cartes style TCG, modes de jeu, PWA et déploiement) est désormais suivie dans [`docs/plan-site-v2.md`](plan-site-v2.md).**

Feuille de route dédiée à l'évolution du site Next.js (`site/`), en complément du plan principal (`docs/plan-tiktok.md`, § 9 bis).

Objectif : transformer le quiz quotidien en **rendez-vous interactif** qui donne envie de revenir chaque jour et de partager, tout en restant **100 % jouable sans compte** en V1.

---

## 1. État actuel (base déjà en place)

- **Pages** : accueil (dernier quiz publié), `/quiz/AAAA-MM-JJ`, `/archives`.
- **Jeu** : 10 questions, chrono 15 s (`reglages.site.dureeChronoSecondes`), explication + lien vers l'article source, partage du score façon Wordle (`site/lib/score.ts`).
- **Stockage joueur** : `localStorage` uniquement (`Progression` : `serie`, `meilleurScore`, `dernierJour`, `scores`).
- **Technique** : Next.js 16 sur Vercel (`cdg1`), lecture Supabase côté serveur uniquement (`site/lib/donnees.ts`, `server-only`, aucune clé dans le navigateur).

---

## 2. Identité personnelle sans compte : comment ça marche ?

On n'a pas besoin de mot de passe ni d'inscription pour que le joueur sente que le site lui appartient. Voici les briques possibles **sans compte**, combinables entre elles :

### A. Profil local automatique (`localStorage`)
Dès la première visite, le navigateur crée un profil local (extension de `Progression` dans `site/lib/score.ts`) contenant :
- Un **pseudo libre** (modifiable à tout moment, ex. « Reporter #4821 » par défaut puis « Noé »).
- Un **titre de rédaction** qui évolue avec l'expérience (*Stagiaire* → *Pigiste* → *Reporter* → *Grand Reporter* → *Rédac' chef*).
- Son **Pigeon personnalisé** (accessoires débloqués + tenue équipée).
- Ses **statistiques** (série, meilleur score, taux de réussite par catégorie, temps moyen).
- Son **album de cartes** collectées.

### B. Identité portable par « code de sauvegarde » (changement d'appareil)
Limite connue du `localStorage` : si le joueur change de téléphone ou vide son navigateur, il perd sa progression.
Solution sans compte ni serveur :
- Un bouton **« Sauvegarder / Transférer mon profil »** exporte le profil en une **chaîne courte compressée** (JSON → compression → Base64url, ou lien magique `/profil?import=...` / QR code).
- Sur un autre appareil, le joueur colle le code (ou scanne le QR code) et retrouve instantanément son pseudo, son Pigeon, sa série et ses cartes.

### C. Identité transportée dans l'URL (pour le social sans base de données)
Pour les interactions entre amis (duel 1v1, carte de profil partagée) :
- Le pseudo, la tenue du Pigeon (ex. `["beret", "loupe"]`) et les résultats du quiz tiennent dans quelques dizaines d'octets encodés en paramètre d'URL (`?defi=...`).
- L'ami qui ouvre le lien voit immédiatement le pseudo et le Pigeon du challenger, **sans aucune base de données** côté serveur.

### D. Ce qui nécessite (plus tard) un vrai compte (Supabase Auth)
Le « sans compte » ne permet pas de :
- Empêcher un joueur curieux de modifier son propre `localStorage` (donc pas de classement mondial officiel ou d'échange de cartes anti-triche).
- Synchroniser automatiquement en temps réel entre PC et téléphone.

**Bonne pratique** : concevoir le profil local avec un numéro de version (`version: 1`) et un format propre. Le jour où on ajoute « Connexion Google » (Supabase Auth), on importe le `localStorage` existant dans la base en un clic, sans que le joueur ne perde rien.

---

## 3. Les 3 pistes d'interactivité

### Piste 1 — La Garde-robe du Pigeon (Personnalisation & Progression)

**Concept** : chaque joueur a son propre Pigeon reporter et débloque des accessoires en jouant, puis l'habille comme il veut.

- **Réutilisation directe** : `video/composants/Pigeon.tsx`, `video/composants/Accessoires.tsx` et `config/tenues.ts` existent déjà (15 accessoires, 6 points d'accroche, règle `MAX_ACCESSOIRES = 2` et 1 seul par point d'accroche).
- **Déblocages liés aux performances** :
  - *Maîtrise par catégorie* (ex. cumuler 10 bonnes réponses dans une catégorie) :
    - Sport → `sifflet`, puis `bandeau`
    - Monde → `globe`
    - Tech → `casque-audio`
    - Culture → `beret`
    - Insolite → `loupe`, puis `chapeau-detective`
    - Économie → `noeud-papillon`
  - *Paliers & série* :
    - 1er quiz terminé → `crayon`
    - Premier 10/10 → `medaille`
    - Série de 7 jours → accessoire spécial (à dessiner, ex. casquette « Rédac' chef »)
  - *Événements du calendrier* (`EVENEMENTS` de `config/tenues.ts`) : jouer pendant Noël, Halloween, le 14 juillet, la Saint-Valentin, la Rentrée ou le Nouvel An débloque l'accessoire saisonnier correspondant (`bonnet-noel`, `chapeau-sorciere`, `cocarde`, `coeur`, `chapeau-fete`).
- **Où apparaît le Pigeon du joueur** :
  - En haut de l'accueil et pendant le quiz (avec réactions : content sur bonne réponse, surpris sur erreur).
  - Sur une page `/pigeon` (vestiaire pour choisir son pseudo et ses 2 accessoires équipés).
  - Sur la **carte de score à partager** (image générée côté navigateur ou aperçu) et dans les duels.
- **Intérêt** : coût de dev faible, identité unique à Quiz Actu, forte motivation à jouer tous les jours et à s'améliorer dans chaque catégorie.

---

### Piste 2 — Les Boosters « Cartes Scoop » & l'Album (Collection)

**Concept** : à la fin de chaque quiz, le joueur gagne un **booster** à ouvrir contenant des cartes illustrées tirées des sujets du quiz qu'il vient de faire.

- **Contenu d'une Carte Scoop** :
  - Image de la question (déjà stockée dans Supabase Storage), catégorie (couleur d'accent), date, titre court du sujet, fait clé (l'explication) et lien vers l'article source.
  - Design dans la charte « papier coloré » (bordure noire, ombre dure, tampon de date).
- **Nombre de cartes gagnées par quiz** :
  - Score 0–4/10 : 1 carte (consolation, on récompense la participation).
  - Score 5–7/10 : 2 cartes.
  - Score 8–9/10 : 3 cartes.
  - Score 10/10 : 3 cartes dont **1 garantie Rare ou Holo**.
- **Système de rareté (basé sur de vraies données)** :
  - **Commune** (bordure papier) : question facile réussie.
  - **Peu commune** (bordure couleur catégorie) : question moyenne réussie.
  - **Rare** (bordure dorée) : question difficile réussie.
  - **Holo / Collector** (effet reflet incliné au survol / gyroscope) : bonne réponse rapide (< 5 s) sur une question difficile, ou récompense de 10/10.
- **Expérience d'ouverture & Album** :
  - Écran de fin de quiz : animation de booster à glisser/cliquer pour révéler les cartes une par une (la plus rare en dernier).
  - Page `/album` : vue par mois (ex. « Novembre 2026 — 18/60 ») ou par catégorie, cartes manquantes en silhouette grisée, clic sur une carte pour relire l'anecdote et ouvrir la source.
  - Rejouer un quiz d'archive permet de débloquer ses cartes (une seule ouverture par date pour éviter le farm infini).
- **Intérêt** : crée un vrai réflexe de collectionneur et valorise les archives.

---

### Piste 3 — Le « Duel par lien » 1v1 asynchrone (Social & Viralité)

**Concept** : défier un ami sur les mêmes 10 questions avec un simple lien, sans avoir besoin d'être connecté en même temps ni d'avoir de compte.

- **Déroulé** :
  1. Le joueur A termine le quiz du jour (ou un quiz d'archive).
  2. Il clique sur **« Défier un ami »** : le site génère un lien (ex. `/quiz/2026-11-28?defi=<payload>`).
  3. Le payload (compact, encodé en Base64url) contient uniquement :
     - `n` : pseudo du joueur A (tronqué à 20 caractères, nettoyé)
     - `a` : ses 0 à 2 accessoires de Pigeon (pour afficher son avatar)
     - `r` : ses 10 résultats (réussi/raté + temps de réponse en secondes, ou score total)
  4. Le joueur B ouvre le lien : bandeau **« Alex t'a défié sur le quiz du 28 novembre ! »** avec le Pigeon d'Alex.
  5. Le joueur B joue les 10 questions normalement (sans voir les réponses d'Alex avant la fin, pour éviter le spoil).
  6. Écran final **Face-à-face** :
     - Score global (ex. *Toi 8/10 vs Alex 7/10*, départage au temps total en cas d'égalité).
     - Détail question par question (qui a eu bon, qui a été le plus rapide).
     - Bouton **« Prendre ma revanche »** (lance un quiz d'archive aléatoire et génère un nouveau lien de défi retour).
- **Garde-fous** :
  - Validation stricte du payload décodé (schéma `zod`, longueur bornée, repli propre sur un quiz normal si le lien est invalide ou modifié).
  - Aucune exécution HTML sur le pseudo (rendu texte React uniquement).
- **Intérêt** : moteur de partage organique (WhatsApp, Discord, commentaires TikTok) avec zéro coût serveur.

---

## 4. Ordre de mise en œuvre recommandé

| Phase | Contenu | Statut |
|---|---|---|
| **Phase 1 — Profil local + Garde-robe** | `site/lib/profil.ts`, `site/components/PigeonSite.tsx`, `/pigeon` (`Vestiaire.tsx`), code de transfert `QA1.`. | **Fait** |
| **Phase 2 — Duel par lien** | `site/lib/defi.ts`, bandeau challenger, face-à-face dans `Jeu.tsx`, bouton revanche. | **Fait** |
| **Phase 3 — Boosters « Cartes Scoop » & Album** | `site/components/Booster.tsx`, `/album` (`Album.tsx`), raretés et anti-farm par date. | **Fait** |
| **Phase 4 (optionnelle) — Comptes & Classement** | Connexion Google via Supabase Auth + migration du `localStorage` + classement du jour. | À faire plus tard |

---

## 5. Règles techniques à respecter

- **Aucune clé Supabase dans le navigateur** : tout reste côté serveur (`site/lib/donnees.ts`) pour les quiz, et côté client (`localStorage` + URL) pour le profil, la garde-robe, les cartes et les duels.
- **Logique pure testable** : calculs de déblocage d'accessoires, tirage/rareté des cartes, encodage/décodage des défis et export/import de profil dans `site/lib/`, couverts par des tests Vitest sans réseau.
- **Charte visuelle** : rester fidèle au style « papier coloré » (fond crème, cartes blanches à bordure noire et ombre dure, couleurs de catégorie).
- **Respect de Next.js 16** : vérifier `site/node_modules/next/dist/docs/` avant d'implémenter de nouvelles routes ou fonctionnalités Next.
