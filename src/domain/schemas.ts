import { z } from "zod";

export const EquipmentSchema = z.enum([
  "ONE_POT",
  "RICE_COOKER",
  "AIR_FRYER",
  "NO_STOVE",
]);

export const DietarySchema = z.enum([
  "HALAL",
  "VEGETARIAN",
  "DAIRY_FREE",
  "LOW_CARB",
]);

export const BudgetSchema = z.enum(["ECONOMICAL", "STANDARD", "SPECIAL"]);

export const DurationSchema = z.enum(["UNDER_15", "UNDER_30", "OVER_30"]);

const csvList = (val: string | null) =>
  val
    ? val
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

export const SearchQueryParamsSchema = z.object({
  q: z.string().max(160).default(""),
  pantry: z.array(z.string().min(1).max(60)).max(20).default([]),
  duration: DurationSchema.nullable().default(null),
  equipment: z.array(EquipmentSchema).default([]),
  diet: z.array(DietarySchema).default([]),
  budget: BudgetSchema.nullable().default(null),
  exclude: z.array(z.string().min(1).max(60)).max(15).default([]),
  assumeStaples: z.boolean().default(true),
  page: z.number().int().min(1).max(50).default(1),
  pageSize: z.number().int().min(1).max(50).default(24),
});

export function parseSearchUrlParams(params: URLSearchParams) {
  const durationRaw = params.get("duration");
  const budgetRaw = params.get("budget");
  const assumeStaplesRaw = params.get("assumeStaples");
  const pageRaw = params.get("page");
  const pageSizeRaw = params.get("pageSize");

  return SearchQueryParamsSchema.safeParse({
    q: params.get("q") ?? "",
    pantry: csvList(params.get("pantry")),
    duration: durationRaw || null,
    equipment: csvList(params.get("equipment")),
    diet: csvList(params.get("diet")),
    budget: budgetRaw || null,
    exclude: csvList(params.get("exclude")),
    assumeStaples: assumeStaplesRaw === null ? true : assumeStaplesRaw !== "0",
    page: pageRaw ? Number(pageRaw) : 1,
    pageSize: pageSizeRaw ? Number(pageSizeRaw) : 24,
  });
}

export const SuggestQuerySchema = z.object({
  q: z.string().max(80).default(""),
  limit: z.number().int().min(1).max(20).default(8),
});

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}
