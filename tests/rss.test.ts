import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { analyserFlux } from "../src/collecte/rss.js";

const lire = (nom: string) => readFileSync(new URL(`./fixtures/${nom}`, import.meta.url), "utf8");

describe("analyserFlux", () => {
  it("lit un flux RSS avec dates et chapôs", () => {
    const articles = analyserFlux(lire("franceinfo.xml"));
    expect(articles.length).toBeGreaterThan(0);
    for (const a of articles) {
      expect(a.url).toMatch(/^https?:\/\//);
      expect(a.titre.length).toBeGreaterThan(0);
      expect(a.chapo).not.toMatch(/<[a-z]/i);
    }
    expect(articles[0].publieLe).toBeInstanceOf(Date);
  });

  it("accepte un flux sans date ni chapô", () => {
    const articles = analyserFlux(lire("leparisien.xml"));
    expect(articles.length).toBeGreaterThan(0);
    expect(articles[0].publieLe).toBeNull();
    expect(articles[0].chapo).toBe("");
  });
});
