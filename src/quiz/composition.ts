export interface ElementOrdonnable {
  difficulte: number;
  categorie: string;
}

// Difficulté croissante ; à difficulté égale, on évite deux catégories identiques de suite.
export function ordonnerQuiz<T extends ElementOrdonnable>(elements: T[]): T[] {
  const restants = [...elements].sort((a, b) => a.difficulte - b.difficulte);
  const resultat: T[] = [];
  while (restants.length) {
    const niveau = restants[0].difficulte;
    const precedente = resultat[resultat.length - 1]?.categorie;
    const candidats = restants.filter((e) => e.difficulte === niveau);
    const choisi = candidats.find((e) => e.categorie !== precedente) ?? candidats[0];
    resultat.push(choisi);
    restants.splice(restants.indexOf(choisi), 1);
  }
  return resultat;
}
