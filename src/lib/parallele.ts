export async function enParallele<T, R>(elements: T[], limite: number, tache: (element: T, indice: number) => Promise<R>): Promise<R[]> {
  const resultats = new Array<R>(elements.length);
  let suivant = 0;
  const travailleur = async () => {
    while (suivant < elements.length) {
      const i = suivant++;
      resultats[i] = await tache(elements[i], i);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limite, elements.length) }, travailleur));
  return resultats;
}
