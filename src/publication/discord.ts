const API = "https://discord.com/api/v10";
const LIMITE = 2000;

// Découpe un texte en messages Discord (2 000 caractères max), de préférence entre deux lignes.
export function decouperMessage(texte: string, limite = LIMITE): string[] {
  const morceaux: string[] = [];
  let reste = texte;
  while (reste.length > limite) {
    let coupe = reste.lastIndexOf("\n", limite);
    if (coupe <= 0) coupe = limite;
    morceaux.push(reste.slice(0, coupe));
    reste = reste.slice(coupe).replace(/^\n/, "");
  }
  if (reste) morceaux.push(reste);
  return morceaux;
}

export async function envoyerDiscord(texte: string, requete: typeof fetch = fetch) {
  const jeton = process.env.DISCORD_BOT_TOKEN;
  const salon = process.env.DISCORD_SALON_ID;
  if (!jeton || !salon) throw new Error("DISCORD_BOT_TOKEN et DISCORD_SALON_ID sont requis");
  for (const contenu of decouperMessage(texte)) {
    const r = await requete(`${API}/channels/${salon}/messages`, {
      method: "POST",
      headers: { Authorization: `Bot ${jeton}`, "Content-Type": "application/json" },
      // Aucune mention possible : un titre d'article ne doit jamais pinger @everyone.
      body: JSON.stringify({ content: contenu, allowed_mentions: { parse: [] } }),
      signal: AbortSignal.timeout(20_000),
    });
    if (!r.ok) throw new Error(`Discord a refusé le message (HTTP ${r.status})`);
  }
}
