import { z } from "zod";
import { LISTE_ACCESSOIRES, MAX_ACCESSOIRES } from "../../config/tenues.js";

export const categories = ["france", "monde", "sport", "tech", "culture", "insolite", "economie", "politique"] as const;

const latin = /^[\p{Script=Latin}\p{N}\p{P}\p{S}\p{Z}]+$/u;
const texteLatin = (max: number, min = 1) =>
  z.string().min(min).max(max).refine((s) => latin.test(s), "caractères non latins");

export const questionSchema = z.object({
  question: texteLatin(140, 10),
  choix: z.array(texteLatin(60)).length(4),
  bonneReponse: z.number().int().min(0).max(3),
  explication: texteLatin(160, 5),
  citation: z.string().min(15),
  categorie: z.enum(categories),
  difficulte: z.number().int().min(1).max(3),
  motsCleImage: z.string().max(60),
  accessoires: z.array(z.enum(LISTE_ACCESSOIRES)).max(MAX_ACCESSOIRES),
});
export type Question = z.infer<typeof questionSchema>;

export const verificationSchema = z.object({
  bonneReponseJuste: z.boolean(),
  autresChoixFaux: z.boolean(),
  neutre: z.boolean(),
  ambigue: z.boolean(),
  sujetSensible: z.boolean(),
  politique: z.boolean(),
  raison: z.string(),
});
export type Verification = z.infer<typeof verificationSchema>;

export const verificationAcceptee = (v: Verification) =>
  v.bonneReponseJuste && v.autresChoixFaux && v.neutre && !v.ambigue && !v.sujetSensible && !v.politique;
