import { describe, expect, it } from "vitest";
import { scaleIngredientQuantity } from "../portion-scaler";

describe("scaleIngredientQuantity", () => {
  it("scales volume using common kitchen fractions", () => {
    const result = scaleIngredientQuantity(
      { quantity: 1, unit: "sdm", unitType: "VOLUME", isScalable: true },
      2,
      3
    );
    expect(result.displayQuantity).toBe("1½");
  });

  it("rounds mass to kitchen-friendly increments and preserves to-taste amounts", () => {
    const grams = scaleIngredientQuantity(
      { quantity: 17, unit: "g", unitType: "MASS", isScalable: true },
      2,
      1
    );
    const taste = scaleIngredientQuantity(
      { quantity: null, unit: null, unitType: "TO_TASTE", isScalable: false },
      2,
      8
    );
    expect(grams.quantity).toBe(10);
    expect(taste.displayQuantity).toBe("secukupnya");
  });

  it("rejects servings outside the supported range", () => {
    expect(() =>
      scaleIngredientQuantity(
        { quantity: 1, unit: "buah", unitType: "COUNT", isScalable: true },
        2,
        11
      )
    ).toThrow(RangeError);
  });
});
