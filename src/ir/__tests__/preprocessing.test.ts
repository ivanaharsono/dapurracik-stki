import { describe, expect, it } from "vitest";
import { preprocessText } from "../preprocessing";
import { stemIndonesianWord } from "../stemmer";

describe("Orang 1 — Indonesian 5-Stage Text Preprocessing & Stemmer", () => {
  it("runs all 5 stages and normalizes local culinary synonyms", () => {
    const trace = preprocessText(
      "Tumisan Cabe Rawit, Brambang, Sereh, Mie & Telor yang Berkuah di 15 Menit!"
    );

    expect(trace.caseFolded).toContain("tumisan cabe rawit");
    expect(trace.normalized).toContain("cabai rawit");
    expect(trace.normalized).toContain("bawang merah");
    expect(trace.normalized).toContain("serai");
    expect(trace.normalized).toContain("mi");
    expect(trace.normalized).toContain("telur");
    expect(trace.tokens).toContain("yang");
    expect(trace.withoutStopwords).not.toContain("yang");
    expect(trace.withoutStopwords).not.toContain("menit");
    expect(trace.stemmed).toEqual(
      expect.arrayContaining(["tumis", "cabai", "rawit", "bawang", "merah", "serai", "telur", "kuah"])
    );
  });

  it("protects culinary roots from over-stemming while stemming affixes", () => {
    for (const root of ["beras", "tempe", "telur", "santan", "serai", "kangkung", "mentega"]) {
      expect(stemIndonesianWord(root)).toBe(root);
    }

    expect(stemIndonesianWord("memasak")).toBe("masak");
    expect(stemIndonesianWord("digoreng")).toBe("goreng");
    expect(stemIndonesianWord("berkuah")).toBe("kuah");
    expect(stemIndonesianWord("pedasnya")).toBe("pedas");
  });

  it("supports ablation flags (useNormalization, useStopwords, useStemming)", () => {
    const raw = "Memasak cabe dan telor yang berkuah";

    const noNorm = preprocessText(raw, { useNormalization: false });
    expect(noNorm.normalized).toContain("cabe");
    expect(noNorm.normalized).toContain("telor");

    const noStop = preprocessText(raw, { useStopwords: false });
    expect(noStop.withoutStopwords).toContain("dan");
    expect(noStop.withoutStopwords).toContain("yang");

    const noStem = preprocessText(raw, { useStemming: false });
    expect(noStem.stemmed).toContain("memasak");
    expect(noStem.stemmed).toContain("berkuah");
  });
});
