const motifsExclus = [
  /\bd[ée]c[èe]s\b/i, /\bmort(e|s|es)?\b/i, /\bmeurtre/i, /\bassassin/i, /\btu[ée]/i, /\battentat/i, /\bterroris/i,
  /\bvictime/i, /\bviol/i, /\bsuicid/i, /\bfusillade/i, /\bmineur/i, /\benfant (tu|mort|disparu)/i,
  /\bproc[èe]s\b/i, /\bmis en examen/i, /\bgarde à vue/i, /\binculp/i, /\bcondamn/i, /\bpédo/i, /\bagression/i,
  /effondr/i, /naufrage/i, /\bbless[ée]s?\b/i, /perquisition/i, /témoin assisté/i, /barbouz/i, /\bincendie mortel/i, /\bdisparu/i,
];

const motifsPolitiques = [
  /\b(rassemblement national|front national|insoumis|renaissance|les r[ée]publicains|parti socialiste|[ée]cologistes?|modem|horizons|reconqu[êe]te|nupes)\b/i,
  /\b(RN|LFI|LR|PS|PCF|UDI)\b/,
  /\b(le pen|bardella|macron|m[ée]lenchon|retailleau|lecornu|attal|philippe [ée]douard|darmanin|bayrou|ciotti|zemmour|glucksmann|ruffin|tondelier|faure|hollande|sarkozy|villepin|borne|brigitte macron|trump|biden|poutine|zelensky|netanyahou|starmer|merz|meloni)\b/i,
  /\b([ée]lections?|pr[ée]sidentielle|l[ée]gislatives?|municipales|scrutin|candidat(ure)? [àa] la (pr[ée]sidence|mairie)|sondage d.intention|d[ée]put[ée]s?|s[ée]nateurs?|assembl[ée]e nationale|s[ée]nat|motion de censure|premier ministre|pr[ée]sident de la r[ée]publique|[ée]lys[ée]e|matignon)\b/i,
];

export const estPolitique = (texte: string) => motifsPolitiques.some((m) => m.test(texte));

export const estSensible = (texte: string) => motifsExclus.some((m) => m.test(texte));

const normaliser = (t: string) =>
  t
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[’‘`]/g, "'")
    .replace(/[«»"“”]/g, "")
    .replace(/\s+/g, " ")
    .trim();

export const citationPresente = (citation: string, source: string) => normaliser(source).includes(normaliser(citation));

export const normaliserTexte = normaliser;

export function problemesQuestion(q: { question: string; choix: string[]; bonneReponse: number }): string[] {
  const problemes: string[] = [];
  const choix = q.choix.map(normaliser);
  if (new Set(choix).size !== choix.length) problemes.push("choix en double");
  const bonne = choix[q.bonneReponse];
  if (bonne && bonne.length > 3 && normaliser(q.question).includes(bonne)) problemes.push("la question contient la réponse");
  if (choix.some((c) => /^(toutes? les|aucune? (de|des)|les deux|tous)/.test(c))) problemes.push("choix du type « toutes les réponses »");
  const unites = q.choix.map((c) => normaliser(c).replace(/\d[\d\s.,]*/g, "").trim().replace(/s\b/g, ""));
  const memeUnite = new Set(unites).size === 1;
  const nombres = q.choix.map((c) => {
    const m = c.match(/\d[\d\s.,]*/);
    return m ? Number(m[0].replace(/\s/g, "").replace(",", ".")) : Number.NaN;
  });
  if (memeUnite && nombres.every((n) => Number.isFinite(n))) {
    const tries = [...nombres].sort((a, b) => a - b);
    const pas = tries[1] - tries[0];
    if (pas > 0 && tries.every((n, i) => i === 0 || Math.abs(n - tries[i - 1] - pas) < 1e-9)) {
      problemes.push("choix en suite régulière");
    }
    const sontAnnees = tries.every((n) => Number.isInteger(n) && n >= 1900 && n <= 2100);
    const tropProches = sontAnnees
      ? tries.some((n, i) => i > 0 && n - tries[i - 1] < 5)
      : tries.some((n, i) => i > 0 && tries[i - 1] > 0 && n / tries[i - 1] < 1.25);
    if (tropProches) problemes.push("choix numériques trop proches");
  }
  return problemes;
}