# Quiz Actu

Génération automatique, chaque jour, d'une vidéo TikTok de quiz sur l'actualité :
10 questions à 4 choix, voix clonée, mascotte animée, fond lié à chaque question, chrono visuel et sonore.

État : **plan uniquement**, rien n'est codé. Feuille de route et décisions : [`docs/plan.md`](docs/plan.md).

## Principe
1. Collecte des flux RSS de plusieurs médias (dernières 24 h).
2. Stockage dans Supabase pour ne jamais répéter un sujet.
3. Génération et vérification de 10 questions par Mistral Large 4.
4. Images, voix (Voxtral TTS 3 avec ma voix clonée + phrases enregistrées) et montage Remotion → `video.mp4` (1080x1920, ≈ 2 min 15).
5. Chaque nuit sur GitHub Actions (PC éteint) ; le matin, message Discord avec le lien de la vidéo et la légende, publication à la main en ~30 s.
6. Site web : le quiz du jour jouable en ligne, avec partage du score et archives.
