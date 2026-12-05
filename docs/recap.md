# Récapitulatif Quiz Actu (2026-12-05)

## Ce que fait le projet
Pipeline quotidien : collecte RSS → regroupement → génération des questions (Mistral) → images → voix → vidéo Remotion → publication (Discord) + site `site/` (Supabase/Vercel). Lancé chaque jour par cron-job.org (`workflow_dispatch` GitHub Actions). Détails : `docs/plan-tiktok*.md`, `docs/plan-site-v2.md`.

## Points de rollback
- Dernier commit stable : `66e411a` (intro mur de liège, accroche fixe, pigeon redessiné) sur `main`, synchronisé avec `origin/main`.
- Commits repères précédents :
  - `4a42986` / `84f2358` : questions plus courtes, tri des sujets
  - `ab0a5d6` : anti-répétition des questions sur 7 jours
  - `d89d361` / `8b10bdc` : plus de schedule GitHub, cron-job.org uniquement
  - `1db458c` : vidéo V2 (accroche, post-it, Ken Burns)
- Retour arrière : `git revert <commit>` (jamais de `reset --hard` sur `main` publié).

## Travail en cours, non committé
- `video/index.tsx` : ajout de la composition `ComparaisonPigeon` (comparaison ancien/nouveau pigeon).
- `video/composants/ComparaisonPigeon.tsx` et `PigeonAncien.tsx` (nouveaux) : outil de comparaison, jetables.
- `prototypes/3d/` (`pigeon.glb`, `cafe-parisien.glb`) : prototypes 3D de l'intro, non utilisés en prod.
- `.agents/` : compétences locales (versionnées). `supabase/.temp/` : ignoré. Références mascotte déplacées dans `assets/references/`.

## Rangement de `sorties/` (rien supprimé, seulement déplacé)
`sorties/` est ignoré par git ; seuls les dossiers `AAAA-MM-JJ/` y sont produits par le pipeline.
```
sorties/archives/
  maquettes/          maquette-tiktok-v1, v2           (~98 Mo)
  videos-anciennes/   vidéo-tiktok-v1, v2, v3          (~125 Mo)
  apercus/            aperçus, intro, site v2, protos 3D, analyse de style
  tests/              tests voix/sigles, pack de sons, nettoyage, verif (376 Mo)
```
Les scripts d'essai (doublons, rendu café/protos 3D, build Blender) sont dans `prototypes/` (versionné).
Gain d'espace possible : `sorties/archives/tests/verif` (376 Mo) et `maquettes/` peuvent être supprimés sans risque pour la prod.

## Règles à retenir
Pas de politique, citation exacte vérifiée, plafond d'appels Mistral, aucun déploiement sans accord (voir `AGENTS.md`).
