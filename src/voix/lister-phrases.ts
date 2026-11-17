import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { CATALOGUE, DOSSIER_PHRASES, fichierPhraseFixe } from "./phrases-fixes.js";

const ton = (id: string) =>
  id === "intro" || id === "outro" ? "enthousiaste, énergique, comme un animateur de jeu" :
  id.startsWith("question-") ? "dynamique, montant, comme on lance la question" :
  id.startsWith("reponse-") ? "joyeux, avec suspense puis bonne nouvelle" :
  id.includes("facile") ? "content, un peu taquin" :
  id.includes("difficile") ? "complice, piégeux" : "encourageant";

await mkdir(DOSSIER_PHRASES, { recursive: true });
const lignes = CATALOGUE.map((p) => `| \`${p.id}\` | ${p.texte} | ${ton(p.id)} | ${fichierPhraseFixe(p.id) ? "✅" : "⬜"} |`);
const contenu = `# Phrases fixes à enregistrer avec ma vraie voix

Ces ${CATALOGUE.length} phrases sont lues par ma vraie voix. Les phrases variables (texte des questions, bonne réponse) restent en voix clonée.
Sans enregistrement, la voix clonée dit aussi ces phrases : on peut donc les ajouter une par une, la vidéo marche à chaque étape.

**Comment** : un fichier par phrase, nommé exactement comme dans la colonne « fichier » (\`.wav\`, \`.mp3\` ou \`.m4a\`), déposé dans ce dossier.
Pour les 4 réactions de même niveau, enregistrer les 2 variantes (la vidéo alterne).

**Conseils** : pièce calme, même micro et même distance pour toutes les phrases, ton d'animateur de jeu énergique, un tout petit
silence avant et après (le montage coupe le reste), pas de respiration bruyante. Le volume est égalisé automatiquement.

| fichier | texte à dire | ton | fait |
|---|---|---|---|
${lignes.join("\n")}

Mettre à jour ce tableau : \`npm run phrases\`.
`;
await writeFile(join(DOSSIER_PHRASES, "README.md"), contenu);
console.log(`${CATALOGUE.filter((p) => fichierPhraseFixe(p.id)).length}/${CATALOGUE.length} phrases enregistrées — liste dans ${DOSSIER_PHRASES}/README.md`);
