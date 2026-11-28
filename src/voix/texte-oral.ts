import { motsLusCommeTels, remplacementsPhonetiques } from "../../config/prononciation.js";

const UNITES = ["zéro", "un", "deux", "trois", "quatre", "cinq", "six", "sept", "huit", "neuf", "dix", "onze", "douze", "treize", "quatorze", "quinze", "seize", "dix-sept", "dix-huit", "dix-neuf"];
const DIZAINES: Record<number, string> = { 20: "vingt", 30: "trente", 40: "quarante", 50: "cinquante", 60: "soixante" };

function moinsDeCent(n: number, fin: boolean): string {
  if (n < 20) return UNITES[n];
  if (n < 70) {
    const d = Math.floor(n / 10) * 10;
    const u = n % 10;
    return u === 0 ? DIZAINES[d] : u === 1 ? `${DIZAINES[d]} et un` : `${DIZAINES[d]}-${UNITES[u]}`;
  }
  if (n < 80) return n === 71 ? "soixante et onze" : `soixante-${UNITES[n - 60]}`;
  if (n === 80) return fin ? "quatre-vingts" : "quatre-vingt";
  return `quatre-vingt-${UNITES[n - 80]}`;
}

function moinsDeMille(n: number, fin: boolean): string {
  const c = Math.floor(n / 100);
  const r = n % 100;
  const parts: string[] = [];
  if (c === 1) parts.push("cent");
  else if (c > 1) parts.push(`${UNITES[c]} ${r === 0 && fin ? "cents" : "cent"}`);
  if (r > 0) parts.push(moinsDeCent(r, fin));
  return parts.join(" ");
}

export function nombreEnLettres(n: number): string {
  if (!Number.isInteger(n) || n < 0 || n >= 1e12) return String(n);
  if (n === 0) return "zéro";
  const milliards = Math.floor(n / 1e9);
  const millions = Math.floor((n % 1e9) / 1e6);
  const milliers = Math.floor((n % 1e6) / 1e3);
  const reste = n % 1e3;
  const parts: string[] = [];
  if (milliards) parts.push(`${moinsDeMille(milliards, true)} milliard${milliards > 1 ? "s" : ""}`);
  if (millions) parts.push(`${moinsDeMille(millions, true)} million${millions > 1 ? "s" : ""}`);
  if (milliers) parts.push(milliers === 1 ? "mille" : `${moinsDeMille(milliers, false)} mille`);
  if (reste) parts.push(moinsDeMille(reste, true));
  return parts.join(" ");
}

export function ordinalEnLettres(n: number, feminin = false): string {
  if (n === 1) return feminin ? "première" : "premier";
  let base = nombreEnLettres(n);
  if (base.endsWith("cinq")) base += "u";
  else if (base.endsWith("neuf")) base = base.slice(0, -1) + "v";
  else if (base.endsWith("e") && !base.endsWith("onze")) base = base.slice(0, -1);
  else if (base.endsWith("s") && /(cents|vingts)$/.test(base)) base = base.slice(0, -1);
  return `${base}ième`;
}

const ROMAINS: Record<string, number> = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
export function romainEnNombre(s: string): number {
  let total = 0;
  for (let i = 0; i < s.length; i++) {
    const v = ROMAINS[s[i]];
    const suivant = ROMAINS[s[i + 1]] ?? 0;
    total += v < suivant ? -v : v;
  }
  return total;
}

// « les années 1950 » se dit « les années cinquante » ; « quatre-vingt » reste invariable.
const DIZAINES_DECENNIE: Record<number, string> = { 1: "dix", 2: "vingt", 3: "trente", 4: "quarante", 5: "cinquante", 6: "soixante", 7: "soixante-dix", 8: "quatre-vingt", 9: "quatre-vingt-dix" };

const entier = (s: string) => Number(s.replace(/[\s\u00a0\u202f.]/g, ""));

function decimalEnLettres(s: string): string {
  const [entiere, decimale] = s.split(",");
  const partieEntiere = nombreEnLettres(entier(entiere));
  if (!decimale) return partieEntiere;
  const zerosDevant = decimale.match(/^0*/)![0].length;
  const reste = decimale.slice(zerosDevant);
  const lettres = [...Array(zerosDevant).fill("zéro"), ...(reste ? [nombreEnLettres(Number(reste))] : [])].join(" ");
  return `${partieEntiere} virgule ${lettres}`;
}

const NOMBRE = String.raw`\d{1,3}(?:[\s\u00a0\u202f]\d{3})+(?:,\d+)?|\d{1,3}(?:\.\d{3})+|\d+(?:,\d+)?`;

export function preparerTexteOral(texte: string): string {
  let t = texte.replace(/\s+/g, " ").trim();

  for (const [nom, oral] of Object.entries(remplacementsPhonetiques)) t = t.replaceAll(nom, oral);

  t = t.replace(/\b(années)\s+(?:19)?([1-9])0\b/gi, (_m, mot: string, d: string) => `${mot} ${DIZAINES_DECENNIE[Number(d)] ?? d}`);
  t = t.replace(/\b(I)(er|ère)\b/g, (_m, _r: string, suffixe: string) => ordinalEnLettres(1, suffixe === "ère"));
  t = t.replace(/\b(X{1,3}(?:IX|IV|V?I{0,3})|IX|IV|VI{0,3}|I{2,3})(e|ème)\b/g, (m, romain: string) => {
    const n = romainEnNombre(romain);
    return n > 0 ? ordinalEnLettres(n, false) : m;
  });
  t = t.replace(/\b(\d+)(er|re|ère|e|ème)\b/g, (_m, n: string, suffixe: string) => ordinalEnLettres(Number(n), suffixe === "re" || suffixe === "ère"));

  t = t.replace(/\b(\d{1,2})\s?h\s?(\d{2})?\b/g, (_m, h: string, min?: string) => {
    const heure = Number(h);
    const libelleHeure = heure === 1 ? "une heure" : `${nombreEnLettres(heure)} heure${heure > 1 ? "s" : ""}`;
    const minutes = min && Number(min) > 0 ? ` ${nombreEnLettres(Number(min))}` : "";
    return `${libelleHeure}${minutes}`;
  });

  t = t.replace(/\s*&\s*/g, " et ");

  t = t.replace(new RegExp(`(${NOMBRE})\\s?(Md|M|k)\\s?€`, "g"), (_m, n: string, u: string) => `${decimalEnLettres(n)} ${u === "Md" ? "milliards" : u === "M" ? "millions" : "mille"} d'euros`);
  t = t.replace(new RegExp(`(${NOMBRE})\\s?%`, "g"), (_m, n: string) => `${decimalEnLettres(n)} pour cent`);
  t = t.replace(new RegExp(`(${NOMBRE})\\s?€`, "g"), (_m, n: string) => `${decimalEnLettres(n)} euros`);
  t = t.replace(new RegExp(`(${NOMBRE})\\s?\\$`, "g"), (_m, n: string) => `${decimalEnLettres(n)} dollars`);
  t = t.replace(new RegExp(`(${NOMBRE})\\s?km/h`, "g"), (_m, n: string) => `${decimalEnLettres(n)} kilomètres par heure`);
  t = t.replace(new RegExp(`(${NOMBRE})\\s?km\\b`, "g"), (_m, n: string) => `${decimalEnLettres(n)} kilomètres`);
  t = t.replace(new RegExp(`(${NOMBRE})\\s?kg\\b`, "g"), (_m, n: string) => `${decimalEnLettres(n)} kilos`);
  t = t.replace(new RegExp(`(${NOMBRE})\\s?°C`, "g"), (_m, n: string) => `${decimalEnLettres(n)} degrés`);
  t = t.replace(/([A-ZÉ]{2,})(\d+)/g, "$1 $2");
  t = t.replace(new RegExp(NOMBRE, "g"), (n) => decimalEnLettres(n));

  t = t.replace(/\b[A-ZÉ]{2,4}\b/g, (sigle) => (motsLusCommeTels.has(sigle) || !/[AEIOUYÉ]/.test(sigle) ? sigle : [...sigle].join(" ")));
  return t;
}

const sansBalises = (t: string) => t.replace(/\[[^\]]*\]/g, " ");

export const textePourComparaison = (t: string) =>
  preparerTexteOral(sansBalises(t)).replace(/\b([A-Z](?:[- ][A-Z])+)\b/g, (m) => m.replace(/[- ]/g, ""));
