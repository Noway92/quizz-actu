export const reglages = {
  nombreQuestions: 10,
  dureeChronoSecondes: 3,
  fraicheurHeures: 24,
  quotasCategories: { france: 6, monde: 3, insolite: 1 },
  quiz: {
    joursSansRepetition: 7,
    fraicheurSujetsHeures: 36,
    maxParCategorie: 2,
    essaisParQuestion: 2,
    parallelisme: 5,
    sujetsDeReserve: 15,
    minCaracteresChapo: 60,
    repartitionDifficulte: [4, 4, 2],
    longueurMaxQuestion: 100,
    longueurMaxChoix: 35,
    maxCandidatsTriage: 30,
  },
  mistral: {
    modeleTexte: "mistral-large-latest",
    modeleTexteLeger: "mistral-small-latest",
    modeleVoix: "voxtral-mini-tts-3-0",
    modeleTranscription: "voxtral-mini-transcribe-3",
    plafondAppelsParJour: 150,
    effortRaisonnement: "medium" as "low" | "medium" | "high",
  },
  http: {
    delaiMaxMs: 15000,
    tentatives: 3,
    pauseParHoteMs: 500,
    userAgent: "QuizActuBot/0.1",
  },
  voix: {
    vitesse: 1.2,
  },
  video: {
    musique: { activee: true, fichier: "musique/chill-wave.mp3", volume: 0.06, volumeParole: 0.025 },
    debitVideo: "1500k",
  },
  images: {
    // Dernier mot-clé Pixabay essayé quand ni le sujet ni son mot général n'ont donné de photo.
    motCleCategorie: { france: "france", monde: "world", sport: "sport", tech: "technology", culture: "culture", insolite: "curiosity", economie: "finance" } as Record<string, string>,
  },
  publication: {
    bucketVideos: "videos",
    bucketImages: "images",
    joursConservationVideos: 7,
    dureeLienSecondes: 7 * 24 * 3600,
    // Heure (Paris) à partir de laquelle le quiz apparaît sur le site : celle de la publication TikTok prévue.
    heureMiseEnLigne: "08:00",
    hashtags: ["#quiz", "#actu", "#culturegenerale"],
    hashtagsCategorie: { france: "#france", monde: "#international", sport: "#sport", tech: "#tech", culture: "#culture", insolite: "#insolite", economie: "#economie" } as Record<string, string>,
    maxHashtags: 5,
    longueurMaxLegende: 2200,
    // false : la légende Discord/TikTok ne cite ni les sources ni les crédits des images (les crédits restent sur le site). true pour les remettre.
    legendeAvecSources: false,
  },
  site: {
    // Sur le site, personne ne lit la question à voix haute : le joueur a besoin de plus de temps que dans la vidéo.
    dureeChronoSecondes: 15,
  },
  couleurs: {
    france: "#2563eb",
    monde: "#f97316",
    sport: "#16a34a",
    tech: "#7c3aed",
    culture: "#ec4899",
    insolite: "#eab308",
    economie: "#0891b2",
    politique: "#64748b",
  },
} as const;
