import { z } from "zod";
import { reglages } from "../../config/reglages.js";
import { LISTE_ACCESSOIRES, MAX_ACCESSOIRES } from "../../config/tenues.js";
import { estAccrocheValide } from "./accroche.js";

export const categories = ["france", "monde", "sport", "tech", "culture", "insolite", "economie", "politique"] as const;

const latin = /^[\p{Script=Latin}\p{N}\p{P}\p{S}\p{Z}]+$/u;
const texteLatin = (max: number, min = 1) =>
  z.string().min(min).max(max).refine((s) => latin.test(s), "caractères non latins");

export const questionSchema = z.object({
  question: texteLatin(reglages.quiz.longueurMaxQuestion, 10),
  choix: z.array(texteLatin(reglages.quiz.longueurMaxChoix)).length(4),
  bonneReponse: z.number().int().min(0).max(3),
  explication: texteLatin(160, 5),
  citation: z.string().min(15),
  categorie: z.enum(categories),
  difficulte: z.number().int().min(1).max(3),
  motsCleImage: z.string().max(60),
  accessoires: z.array(z.enum(LISTE_ACCESSOIRES)).max(MAX_ACCESSOIRES),
  funFact: texteLatin(120, 5).optional(),
});
export type Question = z.infer<typeof questionSchema>;

export const accrocheSchema = z.object({
  accroche: texteLatin(140, 6).refine((s) => estAccrocheValide(s), "accroche interdite ou trop longue"),
});

export const editionQuizSchema = z.object({
  date: z.string(),
  accroche: texteLatin(140, 6).refine((s) => estAccrocheValide(s), "accroche invalide").optional(),
  editionSpeciale: z.boolean().optional(),
  questions: z.array(questionSchema),
});

export const verificationSchema = z.object({
  bonneReponseJuste: z.boolean(),
  autresChoixFaux: z.boolean(),
  neutre: z.boolean(),
  ambigue: z.boolean(),
  tropDifficile: z.boolean(),
  sujetSensible: z.boolean(),
  politique: z.boolean(),
  raison: z.string(),
});
export type Verification = z.infer<typeof verificationSchema>;

export const verificationAcceptee = (v: Verification) =>
  v.bonneReponseJuste && v.autresChoixFaux && v.neutre && !v.ambigue && !v.tropDifficile && !v.sujetSensible && !v.politique;

export const verificationAveugleSchema = z.object({
  comprehensibleSeule: z.boolean(),
  interessante: z.boolean(),
  formulationSimple: z.boolean(),
  niveauAdapte: z.boolean(),
  raison: z.string(),
});
export type VerificationAveugle = z.infer<typeof verificationAveugleSchema>;

export const verificationAveugleAcceptee = (v: VerificationAveugle) =>
  v.comprehensibleSeule && v.interessante && v.formulationSimple && v.niveauAdapte;

export const triageSujetsSchema = z.object({
  notes: z.array(
    z.object({
      id: z.number().int(),
      interet: z.number().int().min(1).max(5),
    }),
  ),
});
