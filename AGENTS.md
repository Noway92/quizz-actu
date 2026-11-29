# Quiz Actu

Générateur quotidien de vidéos TikTok de quiz d'actualité. Feuille de route, décisions et structure cible : `docs/plan-tiktok.md`
(V1, terminée), puis `docs/plan-tiktok-v2.md` (vidéo) et `docs/plan-site-v2.md` (site) pour ce qui reste à faire
(à lire avant toute modification, et à tenir à jour).

## Conventions
- Code, messages, noms de fichiers et de fonctions en **français**. Commentaires rares, seulement pour le « pourquoi ».
- TypeScript (Node 22) partout, pas de Python. Tout passe par l'API Mistral : texte (Mistral Large 4), voix (Voxtral TTS 3),
  contrôle de la voix (Voxtral Transcribe). Une seule clé : `MISTRAL_API_KEY`.
- Sources RSS et réglages (nombre de questions, durée du chrono, couleurs) dans `config/`, jamais en dur dans le code.
- Chaque étape du pipeline lit et écrit dans `sorties/AAAA-MM-JJ/` pour pouvoir reprendre après une erreur.
- Tests Vitest sans réseau, sur des flux et pages sauvegardés dans `tests/fixtures/`.
- Ne jamais committer `.env*`, `sorties/`, `voix/reference/`, ni de modèles téléchargés.
- Supabase : RLS activée sur toutes les tables, clé `service_role` uniquement dans les scripts (local ou CI), jamais affichée.
- Le CLI Supabase est en lecture seule par défaut (mêmes règles que `Site-internet/AGENTS.md`).
- Le site (`site/`) suit les règles de `Site-internet/AGENTS.md` : `vercel.json` en `cdg1`, CLI Vercel en lecture seule, aucun
  déploiement sans accord, aucune clé Supabase dans le navigateur.

## Règles de contenu
- Pas de questions sur des décès, des attentats, des victimes, des mineurs, ni sur des affaires judiciaires en cours.
- **Pas de politique** : aucun parti, élu, candidat, élection ni prise de position, et jamais de personnalité politique nommée
  (filtre `estPolitique` à la sélection, consigne de génération, indicateur `politique` du correcteur).
- Questions factuelles et neutres. La bonne réponse doit figurer dans l'article source.
- Pas d'image d'agence de presse (`og:image`) ni d'image générée représentant une personne réelle.
- Pas de modèle de voix sous licence non commerciale (XTTS, F5-TTS) dans la chaîne de production.

## Pièges connus
- L'API Google Custom Search (ancien projet) est fermée aux nouveaux comptes et s'arrête le 2027-01-01 : ne pas l'utiliser.
- La publication directe TikTok par API reste privée tant que l'application n'est pas auditée : on livre par Discord
  avec le bot de `Other/Appel` (API REST, `DISCORD_BOT_TOKEN` + `DISCORD_SALON_ID`), vidéo en lien signé vers Supabase Storage
  car une pièce jointe Discord est limitée à 10 Mo sans Nitro. `Other/Appel` contient le token en clair : ne jamais le recopier.
- Exécution quotidienne sur GitHub Actions (le PC peut être éteint) : clés dans les secrets du dépôt, jamais dans le code
  ni dans les journaux. Vidéos purgées du stockage après 7 jours.
- Aucun modèle n'est fiable à 100 % : chaque question doit avoir une citation exacte de l'article,
  vérifiée par le code. Les contraintes (4 choix, longueur) sont vérifiées par le schéma `zod`, pas confiées au modèle.
- Un plafond d'appels Mistral par jour est fixé dans `config/reglages.ts` ; ne jamais le contourner.
