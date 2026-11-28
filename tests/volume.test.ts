import { describe, expect, it } from "vitest";
import { enveloppe } from "../src/video/volume";
import { ouvertureBec } from "../video/types";

const signal = (segments: [amplitude: number, images: number][], frequence = 3000, fps = 30) => {
  const parImage = frequence / fps;
  const valeurs: number[] = [];
  for (const [a, n] of segments) for (let i = 0; i < n * parImage; i++) valeurs.push(Math.round(a * 32767 * Math.sin(i / 3)));
  return Int16Array.from(valeurs);
};

describe("enveloppe", () => {
  it("donne une valeur par image, fermée dans les silences et ouverte quand on parle", () => {
    const v = enveloppe(signal([[0, 10], [0.8, 20], [0, 10]]), 3000, 30);
    expect(v).toHaveLength(40);
    expect(v.slice(0, 10).every((x) => x === 0)).toBe(true);
    expect(Math.max(...v.slice(10, 30))).toBe(1);
    expect(v.at(-1)).toBe(0);
  });

  it("referme le bec progressivement plutôt que d'un coup", () => {
    const v = enveloppe(signal([[0.8, 20], [0, 10]]), 3000, 30);
    expect(v[20]).toBeGreaterThan(0);
    expect(v[20]).toBeLessThan(1);
  });
});

describe("ouvertureBec", () => {
  it("lit le volume à l'image voulue, et rien hors de l'audio", () => {
    const a = { fichier: "x.wav", duree: 1, volumes: [0, 0.5, 1] };
    expect(ouvertureBec(a, 10, 11)).toBe(0.5);
    expect(ouvertureBec(a, 10, 9)).toBeUndefined();
    expect(ouvertureBec(a, 10, 13)).toBeUndefined();
    expect(ouvertureBec({ fichier: "x.wav", duree: 1 }, 0, 0)).toBeUndefined();
  });
});
