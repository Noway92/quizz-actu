import { normaliserTexte } from "./filtres.js";

// Mots trop courants pour prouver que deux textes parlent de la même actualité.
const MOTS_VIDES = new Set(
  (
    "dans pour avec sans sous vers chez plus moins tout tous toute toutes cette cettes leur leurs elle elles nous vous mais donc comme " +
    "entre apres avant depuis contre selon alors aussi encore deja tres bien fait faire etre avoir sera sont etait avait peut peuvent " +
    "doit doivent quel quelle quels quelles combien lequel laquelle lesquels pourquoi comment quand ainsi notamment " +
    "france francais francaise francaises monde annee annees jour jours mois semaine novembre decembre janvier fevrier lundi mardi " +
    "mercredi jeudi vendredi samedi dimanche premier premiere nouveau nouvelle nouveaux nouvelles grand grande grands grandes " +
    "titre titres suite annonce annonces pres plusieurs autres autre meme meilleur " +
    "finale finales match matchs equipe equipes joueur joueurs saison coupe deux trois quatre cinq"
  ).split(" "),
);

const SEUIL_COMMUNS = 2;

export function jetonsDe(texte: string): Set<string> {
  return new Set(
    normaliserTexte(texte)
      .split(/[^a-z0-9]+/)
      .filter((m) => m.length >= 4 && !/^\d+$/.test(m) && !MOTS_VIDES.has(m)),
  );
}

// Deux textes parlent de la même actualité s'ils partagent au moins 2 mots distinctifs (noms propres, lieux, sujet).
export function sontProches(a: Set<string>, b: Set<string>): boolean {
  if (!a.size || !b.size) return false;
  const [petit, grand] = a.size <= b.size ? [a, b] : [b, a];
  let communs = 0;
  for (const m of petit) if (grand.has(m)) communs++;
  return communs >= SEUIL_COMMUNS;
}

const motifsChronique = [
  /(^|\P{L})à suivre(\P{L}|$)/iu, /quart d.heure am[ée]ricain/i, /revue de presse/i, /\bchronique\b/i, /l.essentiel de l.actu/i,
  /\ble point sur l.actu/i, /ce qu.il faut retenir/i, /\bflash info\b/i, /\bles infos du\b/i, /\bl.actu du jour\b/i,
  /\bmatinale\b/i, /\bpodcast\b/i, /\bhoroscope\b/i, /\bnewsletter\b/i,
];

// Chroniques et revues d'actu : un seul « sujet » mélange plusieurs actualités et contourne la règle anti-répétition.
export const estChronique = (texte: string) => motifsChronique.some((m) => m.test(texte));

export const ressembleA = (texte: string, autres: Set<string>[]) => {
  const jetons = jetonsDe(texte);
  return autres.some((a) => sontProches(jetons, a));
};
