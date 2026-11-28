import { ACCESSOIRES_PAR_CATEGORIE, ACCROCHES, EVENEMENTS, MAX_ACCESSOIRES, type Accessoire, type Evenement } from "../config/tenues";

const dansLaPeriode = (date: string, { debut, fin }: Evenement) => {
  if (debut.length === 10) return date >= debut && date <= fin;
  const jour = date.slice(5);
  return debut <= fin ? jour >= debut && jour <= fin : jour >= debut || jour <= fin;
};

export const evenementDuJour = (date: string) => EVENEMENTS.find((e) => dansLaPeriode(date, e));

const estAccessoireValide = (valeur: string): valeur is Accessoire => Object.prototype.hasOwnProperty.call(ACCROCHES, valeur);

// Priorité : événement du calendrier, puis accessoires choisis pour la question (ou catégorie en repli) ; jamais deux pièces au même point d'accroche.
export const choisirTenue = (date: string | undefined, categorie?: string, accessoiresQuestion?: readonly string[]): Accessoire[] => {
  const deLaQuestion = (accessoiresQuestion ?? []).filter(estAccessoireValide);
  const deLaCategorie = (categorie && ACCESSOIRES_PAR_CATEGORIE[categorie as keyof typeof ACCESSOIRES_PAR_CATEGORIE]) || [];
  const candidats = [
    ...(date ? evenementDuJour(date)?.accessoires ?? [] : []),
    ...(deLaQuestion.length ? deLaQuestion : deLaCategorie),
  ];
  const tenue: Accessoire[] = [];
  for (const a of candidats) {
    if (tenue.length >= MAX_ACCESSOIRES) break;
    if (!tenue.some((t) => ACCROCHES[t] === ACCROCHES[a])) tenue.push(a);
  }
  return tenue;
};
