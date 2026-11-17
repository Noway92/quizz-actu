export const motsLusCommeTels = new Set([
  "OTAN", "NASA", "ONU", "CAC", "FIFA", "UEFA", "OPEP", "SIDA", "UNESCO", "UNICEF", "PIB", "SMIC", "RATP", "ANPE",
]);

// Réécritures phonétiques simples pour les noms que la synthèse prononce mal (à compléter après écoute).
export const remplacementsPhonetiques: Record<string, string> = {
  Nvidia: "Ènvidia",
  "Essilor-Luxottica": "Essilor Luxottica",
  "CE-25A": "C E vingt-cinq A",
  "NSA Net": "Ène Ès A Nette",
};
