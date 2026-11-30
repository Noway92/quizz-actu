import { afterEach, describe, expect, it, vi } from "vitest";
import { decouperMessage, envoyerDiscord } from "../src/publication/discord";
import { construireLegende } from "../src/publication/legende";
import { dossiersAPurger, heureDeParis } from "../src/publication/stockage";
import { dateDeParis, etapesARefaire } from "../src/quotidien";

const questions = [
  { categorie: "sport", sources: [{ source: "L'Équipe", url: "https://a" }] },
  { categorie: "france", sources: [{ source: "Le Monde", url: "https://b" }, { source: "L'Équipe", url: "https://c" }] },
];

describe("construireLegende", () => {
  it("contient l'accroche et les hashtags, sans sources ni crédits par défaut", () => {
    const l = construireLegende("2026-11-28", questions, ["Jean, CC BY 4.0, via Wikimedia Commons", null, "Photo : Ana, Pixabay"], "https://quiz.exemple.fr");
    expect(l).toContain("Quiz Actu du 28 novembre 2026 : alors, ça te fait combien sur 2 ?");
    expect(l).toContain("Rejoue le quiz : https://quiz.exemple.fr");
    expect(l).not.toContain("Sources :");
    expect(l).not.toContain("Images :");
    expect(l).toMatch(/#quiz .*#sport.*#france/);
  });

  it("peut inclure les sources sans doublon et les crédits", () => {
    const l = construireLegende("2026-11-28", questions, ["Jean, CC BY 4.0, via Wikimedia Commons", null, "Photo : Ana, Pixabay"], "https://quiz.exemple.fr", true);
    expect(l).toContain("Sources : L'Équipe, Le Monde");
    expect(l).toContain("Images : Jean, CC BY 4.0, via Wikimedia Commons · Photo : Ana, Pixabay");
  });

  it("plafonne le nombre de hashtags à 5", () => {
    const beaucoup = ["france", "monde", "sport", "tech", "culture", "insolite", "economie"].map((categorie) => ({ categorie }));
    const l = construireLegende("2026-11-28", beaucoup, []);
    const tags = l.match(/#\S+/g) ?? [];
    expect(tags.length).toBeLessThanOrEqual(5);
  });

  it("raccourcit les crédits plutôt que de dépasser la limite de TikTok", () => {
    const credits = Array.from({ length: 80 }, (_, i) => `Auteur ${i} avec un très long nom, CC BY-SA 4.0, via Wikimedia Commons`);
    const l = construireLegende("2026-11-28", questions, credits, undefined, true);
    expect(l.length).toBeLessThanOrEqual(2200);
    expect(l).toMatch(/\+ \d+ autres crédits sur le site/);
    expect(l).toContain("#quiz");
  });
});

describe("Discord", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("découpe entre deux lignes sous 2 000 caractères", () => {
    const texte = Array.from({ length: 60 }, (_, i) => `ligne ${i} `.repeat(8)).join("\n");
    const morceaux = decouperMessage(texte);
    expect(morceaux.length).toBeGreaterThan(1);
    expect(morceaux.every((m) => m.length <= 2000)).toBe(true);
    expect(morceaux.join("\n")).toBe(texte);
  });

  it("poste sur le salon sans autoriser les mentions", async () => {
    vi.stubEnv("DISCORD_BOT_TOKEN", "jeton-test");
    vi.stubEnv("DISCORD_SALON_ID", "123");
    const requete = vi.fn(async () => new Response("{}", { status: 200 }));
    await envoyerDiscord("Bonjour @everyone", requete as unknown as typeof fetch);
    const [url, options] = requete.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://discord.com/api/v10/channels/123/messages");
    expect((options.headers as Record<string, string>).Authorization).toBe("Bot jeton-test");
    expect(JSON.parse(options.body as string).allowed_mentions).toEqual({ parse: [] });
  });

  it("signale un refus sans afficher le jeton", async () => {
    vi.stubEnv("DISCORD_BOT_TOKEN", "jeton-secret");
    vi.stubEnv("DISCORD_SALON_ID", "123");
    const requete = vi.fn(async () => new Response("", { status: 401 }));
    await expect(envoyerDiscord("x", requete as unknown as typeof fetch)).rejects.toThrow(/HTTP 401/);
    await expect(envoyerDiscord("x", requete as unknown as typeof fetch)).rejects.not.toThrow(/jeton-secret/);
  });
});

describe("stockage", () => {
  it("purge les dossiers de plus de 7 jours seulement", () => {
    const dossiers = ["2026-11-18", "2026-11-20", "2026-11-21", "2026-11-28", "autre"];
    expect(dossiersAPurger(dossiers, new Date("2026-11-28T05:00:00Z"), 7)).toEqual(["2026-11-18", "2026-11-20"]);
  });

  it("convertit l'heure de Paris en tenant compte de l'heure d'été", () => {
    expect(heureDeParis("2026-11-28", "08:00").toISOString()).toBe("2026-11-28T07:00:00.000Z");
    expect(heureDeParis("2026-07-14", "08:00").toISOString()).toBe("2026-07-14T06:00:00.000Z");
  });
});

describe("dateDeParis", () => {
  it("donne la date de Paris, pas celle d'UTC, juste après minuit", () => {
    expect(dateDeParis(new Date("2026-11-27T23:30:00Z"))).toBe("2026-11-28");
    expect(dateDeParis(new Date("2026-07-14T21:59:00Z"))).toBe("2026-07-14");
  });
});

describe("etapesARefaire", () => {
  const noms = (e: { nom: string }[]) => e.map((x) => x.nom);

  it("saute les étapes faites ou dont la sortie existe, mais toujours la préparation", () => {
    const r = etapesARefaire(["collecter", "regrouper"], (s) => s === "quiz.json");
    expect(noms(r)).toEqual(["images", "audio", "preparer", "rendre", "publier"]);
  });

  it("reprend de force à partir d'une étape", () => {
    expect(noms(etapesARefaire(["collecter", "regrouper", "generer"], () => true, "rendre"))).toEqual(["rendre", "publier"]);
    expect(() => etapesARefaire([], () => false, "inconnue")).toThrow(/Étape inconnue/);
  });
});
