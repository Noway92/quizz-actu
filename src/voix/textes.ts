export const LETTRES = ["A", "B", "C", "D"];

export const textesIntro = (accroche?: string, editionSpeciale = false) => {
  const corps = accroche?.trim() || "Tu te crois à l'affût de l'actu ? Prouve-le en dix questions !";
  const prefixe = editionSpeciale ? "Flash info ! Édition spéciale ! " : "";
  return `[emotion=excited]${prefixe}${corps} C'est parti !`;
};

export const textesOutro = () => "[emotion=excited]Dis-moi ton score et ton rang en commentaire, et rendez-vous demain à huit heures !";

// Des ordinaux plutôt que « Question six. » : un chiffre isolé est lu à l'anglaise ou de travers par la synthèse.
const ORDINAUX = ["", "Première", "Deuxième", "Troisième", "Quatrième", "Cinquième", "Sixième", "Septième", "Huitième", "Neuvième"];

export const texteLecture = (numero: number, question: string) => `${texteNumeroQuestion(numero)} ${question}`;

export const texteReponse = (indiceBonneReponse: number, bonneReponse: string) =>
  `[emotion=excited]Réponse ${LETTRES[indiceBonneReponse]} ! ${bonneReponse}.`;

export const texteNumeroQuestion = (numero: number) =>
  numero === 10 ? "[emotion=excited]Dixième et dernière question !" : `[emotion=excited]${ORDINAUX[numero]} question.`;

export const texteLettreReponse = (indice: number) => `[emotion=excited]Réponse ${LETTRES[indice]} !`;

export const REACTIONS: Record<"facile" | "moyen" | "difficile", string[]> = {
  facile: ["Facile !", "Celle-là, tout le monde la connaît !"],
  moyen: ["Pas mal, pas mal !", "Bien joué si tu l'avais !"],
  difficile: ["Celle-là était piégeuse !", "Là, ça se corse !"],
};

export const niveauDifficulte = (d: number): "facile" | "moyen" | "difficile" => (d <= 1 ? "facile" : d === 2 ? "moyen" : "difficile");