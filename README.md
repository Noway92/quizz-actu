# Quiz Actu

Génération automatique, chaque jour, d'une vidéo TikTok de quiz sur l'actualité :
10 questions à 4 choix, voix clonée, mascotte animée, fond lié à chaque question, chrono visuel et sonore.

Feuille de route et décisions : [`docs/plan-tiktok.md`](docs/plan-tiktok.md) (V1), puis [`docs/plan-tiktok-v2.md`](docs/plan-tiktok-v2.md) (vidéo) et [`docs/plan-site-v2.md`](docs/plan-site-v2.md) (site).

## Principe
1. Collecte des flux RSS de plusieurs médias (dernières 24 h).
2. Stockage dans Supabase pour ne jamais répéter un sujet.
3. Génération et vérification de 10 questions par Mistral Large 4.
4. Images, voix (Voxtral TTS 3 avec ma voix clonée + phrases enregistrées), musique de fond avec ducking et montage Remotion → `video.mp4` (1080x1920, ≈ 2 min 15).
5. Chaque matin à 6 h (Paris), cron-job.org lance le workflow GitHub Actions (PC éteint) ; message Discord avec le lien de la vidéo et la légende, publication à la main en ~30 s.
6. Site web : le quiz du jour jouable en ligne, avec partage du score et archives.

## Utilisation en local

### Prérequis
- Node.js 22+ et `ffmpeg` / `ffprobe` dans le `PATH`.
- Installer les dépendances : `npm install`.
- Copier `.env.example` vers `.env` et renseigner les clés (`MISTRAL_API_KEY`, `MISTRAL_VOIX_ID`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `PIXABAY_API_KEY`, `DISCORD_BOT_TOKEN`, `DISCORD_SALON_ID`).

### Tout lancer d'un coup (pipeline complet)
```bash
npm run quotidien
```
Enchaîne toutes les étapes du jour (collecte → regroupement → génération du quiz → images → audio → préparation vidéo → rendu `video.mp4` → publication Supabase/Discord) et écrit les sorties dans `sorties/AAAA-MM-JJ/`. En cas d'erreur, relancer la commande reprend là où elle s'est arrêtée.

### Lancer étape par étape
Utile pour tester ou relancer une seule partie sans tout refaire :

| Commande | Effet |
|---|---|
| `npm run collecter` | Récupère les flux RSS du jour (`sorties/AAAA-MM-JJ/articles.json` + Supabase) |
| `npm run regrouper` | Regroupe les articles en sujets |
| `npm run generer` | Génère et vérifie les 10 questions (`quiz.json` + Supabase) |
| `npm run images` | Télécharge une image par question (Wikimedia / Pixabay / mascotte) |
| `npm run audio` | Synthétise, vérifie et assemble les pistes vocales (vitesse réglable dans `config/reglages.ts`) |
| `npm run preparer-video` | Copie les médias et génère `video/public/donnees.json` |
| `npm run rendre` | Rend la vidéo finale `sorties/AAAA-MM-JJ/video.mp4` |
| `npm run publier` | Envoie la vidéo sur Supabase Storage et poste le lien + légende sur Discord |

### Aperçu, tests et réglages
- `npm run apercu` : ouvre Remotion Studio pour prévisualiser la vidéo en direct après `npm run preparer-video`.
- `npm test` : lance les tests unitaires Vitest (sans appel réseau).
- `npm run typecheck` : vérifie les types TypeScript.
- Les réglages (nombre de questions, durée du chrono, vitesse de la voix, fichier et volume de la musique) se trouvent dans `config/reglages.ts`.
