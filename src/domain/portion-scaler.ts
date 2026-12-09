import type { RecipeIngredientItem, ScaledIngredientResult } from "./types";

const COMMON_FRACTIONS: Array<{ value: number; label: string }> = [
  { value: 0.25, label: "¼" },
  { value: 1 / 3, label: "⅓" },
  { value: 0.5, label: "½" },
  { value: 2 / 3, label: "⅔" },
  { value: 0.75, label: "¾" },
];

function nearestStep(value: number, step: number): number {
  return Math.round(value / step) * step;
}

function roundVolume(value: number, unit: string | null): number {
  if (unit?.toLowerCase().includes("ml")) return nearestStep(value, 5);
  if (value < 3) {
    const options = [0, 1, ...COMMON_FRACTIONS.map(({ value: fraction }) => fraction)];
    const whole = Math.floor(value);
    const fraction = value - whole;
    const rounded = options.reduce((best, candidate) =>
      Math.abs(candidate - fraction) < Math.abs(best - fraction) ? candidate : best
    );
    return whole + rounded;
  }
  if (value <= 6) return nearestStep(value, 0.5);
  return Math.round(value);
}

function roundMass(value: number): number {
  if (value < 100) return nearestStep(value, 5);
  return nearestStep(value, value < 500 ? 10 : 25);
}

function formatNumber(value: number): string {
  if (Number.isInteger(value)) return String(value);
  const whole = Math.floor(value);
  const fraction = value - whole;
  const matching = COMMON_FRACTIONS.find(
    ({ value: candidate }) => Math.abs(candidate - fraction) < 0.03
  );
  if (matching) return whole ? `${whole}${matching.label}` : matching.label;
  return new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 }).format(value);
}

export function scaleIngredientQuantity(
  ingredient: Pick<RecipeIngredientItem, "quantity" | "unit" | "unitType" | "isScalable">,
  defaultServings: number,
  servings: number
): ScaledIngredientResult {
  if (!Number.isInteger(servings) || servings < 1 || servings > 10) {
    throw new RangeError("Jumlah porsi harus bilangan bulat antara 1 dan 10.");
  }
  if (!Number.isInteger(defaultServings) || defaultServings < 1) {
    throw new RangeError("Porsi resep awal harus berupa bilangan bulat positif.");
  }
  if (ingredient.unitType === "TO_TASTE" || ingredient.quantity === null) {
    return {
      quantity: ingredient.quantity,
      displayQuantity: "secukupnya",
      unit: ingredient.unit,
      isApproximate: false,
    };
  }

  const raw = ingredient.isScalable
    ? (ingredient.quantity * servings) / defaultServings
    : ingredient.quantity;
  let quantity = raw;
  if (ingredient.unitType === "MASS") quantity = roundMass(raw);
  else if (ingredient.unitType === "VOLUME") quantity = roundVolume(raw, ingredient.unit);

  return {
    quantity,
    displayQuantity: formatNumber(quantity),
    unit: ingredient.unit,
    isApproximate: quantity !== raw,
  };
}
