import { ACCROCHES, EVENEMENTS, MAX_ACCESSOIRES, type Accessoire } from "../../config/tenues";
import { PALIERS_SERIE, type ModeJeu } from "./constantes";
import { enregistrerPartie, lireProgression, type Progression } from "./score";

export const CLE_PROFIL = "quiz-actu-profil";
export const CLE_ANCIENNE_PROGRESSION = "quiz-actu-progression";

export type RareteCarte = "commune" | "peu-commune" | "rare" | "epique" | "holo";

export interface CarteScoop {
  id: string;
  date: string;
  position: number;
  categorie: string;
  titre: string;
  fait: string;
  image: string | null;
  sourceUrl: string | null;
  rarete: RareteCarte;
  obtenueLe: string;
}

export interface ProfilJoueur extends Progression {
  version: 1;
  pseudo: string;
  bonnesParCategorie: Record<string, number>;
  accessoiresDebloques: Accessoire[];
  accessoiresEquipes: Accessoire[];
  cartes: CarteScoop[];
  boostersOuverts: string[];
  deckIds: string[];
  modesParDate: Record<string, ModeJeu>;
  surviesReussies: string[];
}

export interface QuestionPourBooster {
  position: number;
  texte: string;
  explication: string;
  categorie: string;
  image: string | null;
  sourceUrl: string | null;
}

export interface RegleAccessoire {
  id: Accessoire;
  nom: string;
  condition: string;
  categorie?: string;
  objectif?: number;
  evenement?: string;
}

export const TOUS_ACCESSOIRES = Object.keys(ACCROCHES) as Accessoire[];
const SET_ACCESSOIRES = new Set<string>(TOUS_ACCESSOIRES);
const RARETES_VALIDES = new Set<string>(["commune", "peu-commune", "rare", "epique", "holo"]);

export const REGLES_ACCESSOIRES: RegleAccessoire[] = [
  { id: "crayon", nom: "Crayon de reporter", condition: "Terminer 1 quiz" },
  { id: "medaille", nom: "Médaille d'or", condition: "Faire un sans-faute (10/10)" },
  { id: "sifflet", nom: "Sifflet", condition: "3 bonnes réponses en Sport", categorie: "sport", objectif: 3 },
  { id: "bandeau", nom: "Bandeau de sport", condition: "8 bonnes réponses en Sport", categorie: "sport", objectif: 8 },
  { id: "globe", nom: "Globe terrestre", condition: "3 bonnes réponses en Monde", categorie: "monde", objectif: 3 },
  { id: "casque-audio", nom: "Casque audio", condition: "3 bonnes réponses en Tech", categorie: "tech", objectif: 3 },
  { id: "beret", nom: "Béret", condition: "3 bonnes réponses en Culture", categorie: "culture", objectif: 3 },
  { id: "loupe", nom: "Loupe", condition: "3 bonnes réponses en Insolite", categorie: "insolite", objectif: 3 },
  { id: "chapeau-detective", nom: "Chapeau de détective", condition: "8 bonnes réponses en Insolite", categorie: "insolite", objectif: 8 },
  { id: "noeud-papillon", nom: "Nœud papillon", condition: "3 bonnes réponses en Économie", categorie: "economie", objectif: 3 },
  { id: "chapeau-fete", nom: "Chapeau de fête", condition: "Jouer pour le Nouvel An", evenement: "Nouvel An" },
  { id: "coeur", nom: "Cœur", condition: "Jouer à la Saint-Valentin", evenement: "Saint-Valentin" },
  { id: "cocarde", nom: "Cocarde", condition: "Jouer pour le 14 juillet", evenement: "14 juillet" },
  { id: "chapeau-sorciere", nom: "Chapeau de sorcière", condition: "Jouer pendant Halloween", evenement: "Halloween" },
  { id: "bonnet-noel", nom: "Bonnet de Noël", condition: "Jouer pendant Noël", evenement: "Noël" },
  { id: "casquette", nom: "Casquette PRESSE", condition: "3 bonnes réponses en France", categorie: "france", objectif: 3 },
  { id: "parapluie", nom: "Parapluie météo", condition: "8 bonnes réponses en France", categorie: "france", objectif: 8 },
  { id: "casque-astronaute", nom: "Casque d'astronaute", condition: "8 bonnes réponses en Tech", categorie: "tech", objectif: 8 },
];

export const PROFIL_VIDE: ProfilJoueur = {
  version: 1,
  pseudo: "Reporter",
  serie: 0,
  meilleurScore: 0,
  dernierJour: null,
  scores: {},
  bonnesParCategorie: {},
  accessoiresDebloques: [],
  accessoiresEquipes: [],
  cartes: [],
  boostersOuverts: [],
  deckIds: [],
  modesParDate: {},
  surviesReussies: [],
};

export function nettoyerPseudo(brut: string): string {
  const propre = brut.replace(/\s+/g, " ").trim().slice(0, 20);
  return propre || "Reporter";
}

export function gradeDuJoueur(profil: ProfilJoueur): string {
  const nb = Object.keys(profil.scores).length;
  if (nb >= 15) return "Rédac' chef";
  if (nb >= 7) return "Grand Reporter";
  if (nb >= 3) return "Reporter";
  if (nb >= 1) return "Pigiste";
  return "Stagiaire";
}

function dansPeriode(dateIso: string, debut: string, fin: string): boolean {
  const cible = debut.length === 5 ? dateIso.slice(5) : dateIso;
  return debut <= fin ? cible >= debut && cible <= fin : cible >= debut || cible <= fin;
}

export function accessoiresEvenementDate(dateIso: string): Accessoire[] {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateIso)) return [];
  const trouves: Accessoire[] = [];
  for (const ev of EVENEMENTS) {
    if (dansPeriode(dateIso, ev.debut, ev.fin)) {
      for (const acc of ev.accessoires) {
        if (!trouves.includes(acc)) trouves.push(acc);
      }
    }
  }
  return trouves;
}

export function filtrerAccessoiresEquipes(liste: Accessoire[], debloques: Accessoire[]): Accessoire[] {
  const setDebloques = new Set(debloques);
  const accrochesPrises = new Set<string>();
  const resultat: Accessoire[] = [];
  for (const acc of liste) {
    if (!setDebloques.has(acc)) continue;
    const accroche = ACCROCHES[acc];
    if (accrochesPrises.has(accroche)) continue;
    accrochesPrises.add(accroche);
    resultat.push(acc);
    if (resultat.length >= MAX_ACCESSOIRES) break;
  }
  return resultat;
}

export function equiperAccessoire(profil: ProfilJoueur, accessoire: Accessoire): ProfilJoueur {
  if (!profil.accessoiresDebloques.includes(accessoire)) return profil;
  if (profil.accessoiresEquipes.includes(accessoire)) {
    return { ...profil, accessoiresEquipes: profil.accessoiresEquipes.filter((a) => a !== accessoire) };
  }
  const accroche = ACCROCHES[accessoire];
  const sansConflit = profil.accessoiresEquipes.filter((a) => ACCROCHES[a] !== accroche);
  const suivants = [...sansConflit, accessoire].slice(-MAX_ACCESSOIRES);
  return { ...profil, accessoiresEquipes: suivants };
}

export function calculerNouveauxAccessoires(
  profil: ProfilJoueur,
  dateQuiz: string,
  score: number,
  nbQuestions: number,
): Accessoire[] {
  const deja = new Set(profil.accessoiresDebloques);
  const nouveaux: Accessoire[] = [];
  const ajouter = (acc: Accessoire) => {
    if (!deja.has(acc) && !nouveaux.includes(acc)) nouveaux.push(acc);
  };

  if (Object.keys(profil.scores).length >= 1) ajouter("crayon");
  if (nbQuestions > 0 && score === nbQuestions) ajouter("medaille");

  for (const regle of REGLES_ACCESSOIRES) {
    if (regle.categorie && regle.objectif) {
      if ((profil.bonnesParCategorie[regle.categorie] ?? 0) >= regle.objectif) {
        ajouter(regle.id);
      }
    }
  }

  for (const acc of accessoiresEvenementDate(dateQuiz)) {
    ajouter(acc);
  }

  for (const palier of PALIERS_SERIE) {
    if (palier.accessoire && profil.serie >= palier.jours) {
      ajouter(palier.accessoire);
    }
  }

  return nouveaux;
}

export function enregistrerModeJour(profil: ProfilJoueur, date: string, mode: ModeJeu): ProfilJoueur {
  if (profil.modesParDate[date]) return profil;
  return {
    ...profil,
    modesParDate: { ...profil.modesParDate, [date]: mode },
  };
}

export interface ResultatEnregistrement {
  profil: ProfilJoueur;
  nouveauxAccessoires: Accessoire[];
}

export interface OptionsEnregistrement {
  mode?: ModeJeu;
  survieReussie?: boolean;
}

export function enregistrerPartieProfil(
  profil: ProfilJoueur,
  date: string,
  questions: { categorie: string }[],
  resultats: boolean[],
  dernierQuiz: string,
  options?: OptionsEnregistrement,
): ResultatEnregistrement {
  const score = resultats.filter(Boolean).length;
  const dejaJoue = date in profil.scores;
  const base = enregistrerPartie(profil, date, score, dernierQuiz);

  const bonnesParCategorie = { ...profil.bonnesParCategorie };
  if (!dejaJoue) {
    questions.forEach((q, i) => {
      if (resultats[i]) {
        bonnesParCategorie[q.categorie] = (bonnesParCategorie[q.categorie] ?? 0) + 1;
      }
    });
  }

  const modesParDate =
    options?.mode && !profil.modesParDate[date]
      ? { ...profil.modesParDate, [date]: options.mode }
      : profil.modesParDate;

  const surviesReussies =
    options?.survieReussie && !profil.surviesReussies.includes(date)
      ? [...profil.surviesReussies, date]
      : profil.surviesReussies;

  const intermediaire: ProfilJoueur = {
    ...profil,
    ...base,
    bonnesParCategorie,
    modesParDate,
    surviesReussies,
  };

  const nouveauxAccessoires = calculerNouveauxAccessoires(intermediaire, date, score, questions.length);
  const accessoiresDebloques = [...intermediaire.accessoiresDebloques, ...nouveauxAccessoires];
  return {
    profil: { ...intermediaire, accessoiresDebloques },
    nouveauxAccessoires,
  };
}

const ORDRE_RARETE: Record<RareteCarte, number> = {
  commune: 0,
  "peu-commune": 1,
  rare: 2,
  epique: 3,
  holo: 4,
};

// Probabilités cumulées [holo, epique, rare, peu-commune] (le reste = commune). Jamais 100 % garanti.
export function tirerRarete(
  ok: boolean,
  position: number,
  temps: number,
  parfait: boolean,
  alea = Math.random,
  bonusRarete = 0,
): RareteCarte {
  const r = alea();
  let pHolo = 0;
  let pEpique = 0;
  let pRare = 0.01;
  let pPeuCommune = 0.12;

  if (ok) {
    if (parfait) {
      pHolo = 0.005;
      pEpique = 0.05;
      pRare = 0.25;
      pPeuCommune = 0.4;
    } else if (position >= 8 || temps <= 4) {
      pHolo = 0.0025;
      pEpique = 0.025;
      pRare = 0.15;
      pPeuCommune = 0.35;
    } else {
      pHolo = 0.001;
      pEpique = 0.01;
      pRare = 0.08;
      pPeuCommune = 0.28;
    }
    if (bonusRarete > 0) {
      const facteur = 1 + Math.min(0.5, bonusRarete);
      pHolo = Math.min(0.04, pHolo * facteur);
      pEpique = Math.min(0.14, pEpique * facteur);
      pRare = Math.min(0.35, pRare * facteur);
      pPeuCommune = Math.min(0.42, pPeuCommune * facteur);
    }
  }

  if (r < pHolo) return "holo";
  if (r < pHolo + pEpique) return "epique";
  if (r < pHolo + pEpique + pRare) return "rare";
  if (r < pHolo + pEpique + pRare + pPeuCommune) return "peu-commune";
  return "commune";
}

export function tirerBooster(
  date: string,
  questions: QuestionPourBooster[],
  resultats: boolean[],
  tempsReponses: number[],
  alea = Math.random,
  bonusRarete = 0,
): CarteScoop[] {
  if (!questions.length) return [];
  const score = resultats.filter(Boolean).length;
  const ratio = score / questions.length;
  let cibleCartes = 1;
  if (ratio >= 0.8) cibleCartes = 3;
  else if (ratio >= 0.5) cibleCartes = 2;
  const nbCartes = Math.min(questions.length, cibleCartes);
  const parfait = score === questions.length;

  const indicesReussis = questions.map((_, i) => i).filter((i) => resultats[i]);
  const indicesRates = questions.map((_, i) => i).filter((i) => !resultats[i]);

  // On privilégie les questions les plus difficiles réussies (positions hautes), puis les autres.
  const ordreReussis = [...indicesReussis].sort((a, b) => questions[b].position - questions[a].position);
  const choisis = [...ordreReussis, ...indicesRates].slice(0, nbCartes);

  const cartes: CarteScoop[] = choisis.map((idx) => {
    const q = questions[idx];
    const ok = !!resultats[idx];
    const temps = tempsReponses[idx] ?? 99;
    const rarete = tirerRarete(ok, q.position, temps, parfait, alea, bonusRarete);
    return {
      id: `${date}-q${q.position}`,
      date,
      position: q.position,
      categorie: q.categorie,
      titre: q.texte,
      fait: q.explication,
      image: q.image,
      sourceUrl: q.sourceUrl,
      rarete,
      obtenueLe: date,
    };
  });

  cartes.sort((a, b) => ORDRE_RARETE[a.rarete] - ORDRE_RARETE[b.rarete]);

  return cartes;
}

export function enregistrerBooster(profil: ProfilJoueur, date: string, nouvellesCartes: CarteScoop[]): ProfilJoueur {
  if (profil.boostersOuverts.includes(date)) return profil;
  const parId = new Map(profil.cartes.map((c) => [c.id, c]));
  for (const carte of nouvellesCartes) {
    const existante = parId.get(carte.id);
    if (!existante || ORDRE_RARETE[carte.rarete] > ORDRE_RARETE[existante.rarete]) {
      parId.set(carte.id, carte);
    }
  }
  return {
    ...profil,
    cartes: Array.from(parId.values()),
    boostersOuverts: [...profil.boostersOuverts, date],
  };
}

function nettoyerCarte(brut: unknown): CarteScoop | null {
  if (!brut || typeof brut !== "object") return null;
  const c = brut as Record<string, unknown>;
  if (typeof c.id !== "string" || typeof c.date !== "string" || typeof c.titre !== "string") return null;
  const rarete = typeof c.rarete === "string" && RARETES_VALIDES.has(c.rarete) ? (c.rarete as RareteCarte) : "commune";
  return {
    id: c.id.slice(0, 40),
    date: c.date.slice(0, 10),
    position: Number(c.position) || 1,
    categorie: typeof c.categorie === "string" ? c.categorie.slice(0, 30) : "france",
    titre: c.titre.slice(0, 240),
    fait: typeof c.fait === "string" ? c.fait.slice(0, 500) : "",
    image: typeof c.image === "string" && /^https:\/\//.test(c.image) ? c.image : null,
    sourceUrl: typeof c.sourceUrl === "string" && /^https?:\/\//.test(c.sourceUrl) ? c.sourceUrl : null,
    rarete,
    obtenueLe: typeof c.obtenueLe === "string" ? c.obtenueLe.slice(0, 10) : c.date.slice(0, 10),
  };
}

export function lireProfil(brut: string | null, ancienneProgression: string | null = null): ProfilJoueur {
  if (!brut && ancienneProgression) {
    const ancien = lireProgression(ancienneProgression);
    const debloques: Accessoire[] = [];
    if (Object.keys(ancien.scores).length >= 1) debloques.push("crayon");
    if (ancien.meilleurScore >= 10) debloques.push("medaille");
    return { ...PROFIL_VIDE, ...ancien, accessoiresDebloques: debloques };
  }
  try {
    const p = JSON.parse(brut ?? "") as Partial<ProfilJoueur>;
    if (!p || typeof p !== "object") return PROFIL_VIDE;
    const base = lireProgression(brut);
    const bonnesParCategorie: Record<string, number> = {};
    if (p.bonnesParCategorie && typeof p.bonnesParCategorie === "object") {
      for (const [k, v] of Object.entries(p.bonnesParCategorie)) {
        const n = Number(v);
        if (Number.isFinite(n) && n > 0) bonnesParCategorie[k] = Math.floor(n);
      }
    }
    const accessoiresDebloques = Array.isArray(p.accessoiresDebloques)
      ? Array.from(new Set(p.accessoiresDebloques.filter((a): a is Accessoire => typeof a === "string" && SET_ACCESSOIRES.has(a))))
      : [];
    const accessoiresEquipes = Array.isArray(p.accessoiresEquipes)
      ? filtrerAccessoiresEquipes(
          p.accessoiresEquipes.filter((a): a is Accessoire => typeof a === "string" && SET_ACCESSOIRES.has(a)),
          accessoiresDebloques,
        )
      : [];
    const cartes = Array.isArray(p.cartes)
      ? p.cartes.map(nettoyerCarte).filter((c): c is CarteScoop => c !== null)
      : [];
    const boostersOuverts = Array.isArray(p.boostersOuverts)
      ? Array.from(new Set(p.boostersOuverts.filter((d): d is string => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d))))
      : [];
    const idsCartes = new Set(cartes.map((c) => c.id));
    const deckIds = Array.isArray(p.deckIds)
      ? Array.from(new Set(p.deckIds.filter((id): id is string => typeof id === "string" && idsCartes.has(id)))).slice(0, 10)
      : [];
    const modesParDate: Record<string, ModeJeu> = {};
    if (p.modesParDate && typeof p.modesParDate === "object") {
      for (const [k, v] of Object.entries(p.modesParDate)) {
        if (/^\d{4}-\d{2}-\d{2}$/.test(k) && (v === "normal" || v === "survie")) {
          modesParDate[k] = v;
        }
      }
    }
    const surviesReussies = Array.isArray(p.surviesReussies)
      ? Array.from(new Set(p.surviesReussies.filter((d): d is string => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d))))
      : [];

    return {
      version: 1,
      pseudo: typeof p.pseudo === "string" ? nettoyerPseudo(p.pseudo) : PROFIL_VIDE.pseudo,
      ...base,
      bonnesParCategorie,
      accessoiresDebloques,
      accessoiresEquipes,
      cartes,
      boostersOuverts,
      deckIds,
      modesParDate,
      surviesReussies,
    };
  } catch {
    return PROFIL_VIDE;
  }
}

export function versBase64Url(texte: string): string {
  const octets = new TextEncoder().encode(texte);
  let binaire = "";
  for (const o of octets) binaire += String.fromCharCode(o);
  return btoa(binaire).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function depuisBase64Url(code: string): string {
  const base64 = code.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (code.length % 4)) % 4);
  const binaire = atob(base64);
  const octets = Uint8Array.from(binaire, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(octets);
}

const PREFIXE_EXPORT = "QA1.";

export function exporterProfil(profil: ProfilJoueur): string {
  return PREFIXE_EXPORT + versBase64Url(JSON.stringify(profil));
}

export function importerProfil(code: string): ProfilJoueur | null {
  const propre = code.trim();
  if (!propre.startsWith(PREFIXE_EXPORT)) return null;
  try {
    const json = depuisBase64Url(propre.slice(PREFIXE_EXPORT.length));
    const brut = JSON.parse(json) as { version?: unknown };
    if (!brut || typeof brut !== "object" || brut.version !== 1) return null;
    return lireProfil(json);
  } catch {
    return null;
  }
}

export function chargerProfilLocal(): ProfilJoueur {
  if (typeof window === "undefined") return PROFIL_VIDE;
  try {
    const brut = window.localStorage.getItem(CLE_PROFIL);
    const ancien = brut ? null : window.localStorage.getItem(CLE_ANCIENNE_PROGRESSION);
    const profil = lireProfil(brut, ancien);
    if (!brut && ancien) {
      window.localStorage.setItem(CLE_PROFIL, JSON.stringify(profil));
    }
    return profil;
  } catch {
    return PROFIL_VIDE;
  }
}

export function basculerCarteDeck(profil: ProfilJoueur, carteId: string, max = 10): ProfilJoueur {
  if (!profil.cartes.some((c) => c.id === carteId)) return profil;
  if (profil.deckIds.includes(carteId)) {
    return { ...profil, deckIds: profil.deckIds.filter((id) => id !== carteId) };
  }
  if (profil.deckIds.length >= max) return profil;
  return { ...profil, deckIds: [...profil.deckIds, carteId] };
}

export function sauvegarderProfilLocal(profil: ProfilJoueur): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CLE_PROFIL, JSON.stringify(profil));
  } catch {
    // Stockage indisponible (navigation privée stricte ou quota plein) : on continue en mémoire.
  }
}
