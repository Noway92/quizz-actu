import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { z } from "zod";
import { reglages } from "../../config/reglages.js";

export interface Consommation {
  appels: number;
  jetonsEntree: number;
  jetonsSortie: number;
}

const fichierCompteur = () => join("sorties", new Date().toISOString().slice(0, 10), "consommation-mistral.json");

async function lireCompteur(): Promise<Consommation> {
  try {
    return JSON.parse(await readFile(fichierCompteur(), "utf8"));
  } catch {
    return { appels: 0, jetonsEntree: 0, jetonsSortie: 0 };
  }
}

async function ecrireCompteur(c: Consommation) {
  await mkdir(join("sorties", new Date().toISOString().slice(0, 10)), { recursive: true });
  await writeFile(fichierCompteur(), JSON.stringify(c, null, 2));
}

let verrou: Promise<void> = Promise.resolve();

export async function consommationDuJour() {
  return lireCompteur();
}

export interface OptionsChat<T extends z.ZodType> {
  modele?: string;
  systeme: string;
  utilisateur: string;
  schema: T;
  nomSchema: string;
  temperature?: number;
  effortRaisonnement?: "low" | "medium" | "high";
}

export async function demanderJson<T extends z.ZodType>(o: OptionsChat<T>): Promise<z.infer<T>> {
  const avant = await lireCompteur();
  if (avant.appels >= reglages.mistral.plafondAppelsParJour) {
    throw new Error(`Plafond de ${reglages.mistral.plafondAppelsParJour} appels Mistral par jour atteint`);
  }

  const corps: Record<string, unknown> = {
    model: o.modele ?? reglages.mistral.modeleTexte,
    temperature: o.temperature ?? 0.3,
    messages: [
      { role: "system", content: o.systeme },
      { role: "user", content: o.utilisateur },
    ],
    response_format: {
      type: "json_schema",
      json_schema: { name: o.nomSchema, strict: true, schema: z.toJSONSchema(o.schema) },
    },
  };
  if (o.effortRaisonnement) corps.reasoning_effort = o.effortRaisonnement;

  let r: Response | undefined;
  for (let essai = 1; essai <= 3; essai++) {
    r = await fetch("https://api.mistral.ai/v1/chat/completions", {
      method: "POST",
      headers: { Authorization: "Bearer " + (process.env.MISTRAL_API_KEY ?? "").trim(), "Content-Type": "application/json" },
      body: JSON.stringify(corps),
      signal: AbortSignal.timeout(180_000),
    });
    if (r.status !== 429 && r.status < 500) break;
    await new Promise((ok) => setTimeout(ok, 2000 * essai));
  }
  if (!r || !r.ok) throw new Error(`Mistral : HTTP ${r?.status} ${(await r?.text())?.slice(0, 300)}`);
  const j = await r.json();

  verrou = verrou.then(async () => {
    const compteur = await lireCompteur();
    compteur.appels += 1;
    compteur.jetonsEntree += j.usage?.prompt_tokens ?? 0;
    compteur.jetonsSortie += j.usage?.completion_tokens ?? 0;
    await ecrireCompteur(compteur);
  });
  await verrou;

  const contenu = j.choices[0].message.content;
  const texte = typeof contenu === "string" ? contenu : contenu.map((c: { text?: string }) => c.text ?? "").join("");
  return o.schema.parse(JSON.parse(texte));
}

