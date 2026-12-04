import { describe, expect, it } from "vitest";
import { dedoublonner, filtrerRecents, hashTitre, normaliserUrl, type Article } from "../src/collecte/articles.js";
import { extraireTexteHtml } from "../src/collecte/texte-article.js";

const art = (titre: string, url: string, publieLe: Date | null): Article => ({
  titre, url, publieLe, chapo: "", source: "x", categorie: "france", hashTitre: hashTitre(titre),
});

describe("collecte", () => {
  it("retire les paramètres de suivi des URL", () => {
    expect(normaliserUrl("https://a.fr/x?utm_source=z&id=2#haut")).toBe("https://a.fr/x?id=2");
  });

  it("ignore accents et casse dans le hash du titre", () => {
    expect(hashTitre("Élection : Le vote!")).toBe(hashTitre("election le vote"));
  });

  it("dédoublonne par URL et par titre", () => {
    const liste = [art("Titre A", "https://a.fr/1", null), art("titre a", "https://b.fr/2", null), art("Autre", "https://a.fr/1", null)];
    expect(dedoublonner(liste)).toHaveLength(1);
  });

  it("filtre les articles de plus de 24 h mais garde ceux sans date", () => {
    const maintenant = Date.parse("2026-11-17T12:00:00Z");
    const liste = [
      art("Récent", "https://a.fr/1", new Date("2026-11-17T08:00:00Z")),
      art("Ancien", "https://a.fr/2", new Date("2026-11-15T08:00:00Z")),
      art("Sans date", "https://a.fr/3", null),
    ];
    expect(filtrerRecents(liste, maintenant).map((a) => a.titre)).toEqual(["Récent", "Sans date"]);
  });

  it("n'extrait que l'article principal et ignore les encarts « À lire aussi »", () => {
    const html = `
      <main>
        <article>
          <p>Premier paragraphe complet sur le sujet principal de Grenoble et son jumelage municipal avec une ville étrangère.</p>
          <p>Deuxième paragraphe détaillant les raisons de cette décision votée en conseil municipal après plusieurs mois de débats.</p>
          <p><a href="/autre">Deux Russes arrêtés et expulsés pour avoir piloté un drone au-dessus des Invalides à Paris hier soir.</a></p>
          <div class="related-articles"><p>Un autre article recommandé totalement sans rapport qui parle d'un tout autre événement national.</p></div>
        </article>
        <article>
          <p>Carte secondaire hors sujet : Deux Russes arrêtés et expulsés après le survol des Invalides à Paris.</p>
        </article>
      </main>`;
    const extrait = extraireTexteHtml(html, "Chapô sur Grenoble.");
    expect(extrait).toContain("conseil municipal");
    expect(extrait).not.toContain("Invalides");
    expect(extrait).not.toContain("recommandé");
  });
});
