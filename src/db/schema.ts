import {
  boolean,
  index,
  integer,
  numeric,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export const ingredients = pgTable(
  "ingredients",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: text("slug").notNull(),
    canonicalName: text("canonical_name").notNull(),
    category: text("category").notNull(),
    isPantryStaple: boolean("is_pantry_staple").notNull().default(false),
    allergens: text("allergens").array().notNull().default([]),
    quickSubstitute: text("quick_substitute"),
  },
  (table) => [uniqueIndex("ingredients_slug_uidx").on(table.slug)]
);

export const ingredientSynonyms = pgTable(
  "ingredient_synonyms",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    ingredientId: uuid("ingredient_id")
      .notNull()
      .references(() => ingredients.id, { onDelete: "cascade" }),
    term: text("term").notNull(),
    normalizedTerm: text("normalized_term").notNull(),
  },
  (table) => [
    uniqueIndex("ingredient_synonyms_norm_uidx").on(table.normalizedTerm),
    index("ingredient_synonyms_ing_idx").on(table.ingredientId),
  ]
);

export const recipes = pgTable(
  "recipes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    docCode: text("doc_code").notNull(),
    slug: text("slug").notNull(),
    title: text("title").notNull(),
    subtitle: text("subtitle").notNull(),
    visualStyle: text("visual_style").notNull(),
    imageUrl: text("image_url").notNull(),
    imageAlt: text("image_alt").notNull(),
    prepTimeMin: integer("prep_time_min").notNull(),
    cookTimeMin: integer("cook_time_min").notNull(),
    totalTimeMin: integer("total_time_min").notNull(),
    defaultServings: integer("default_servings").notNull().default(2),
    budgetTier: text("budget_tier").notNull(),
    estimatedCostIdr: integer("estimated_cost_idr").notNull(),
    equipment: text("equipment").array().notNull().default([]),
    dietaryTags: text("dietary_tags").array().notNull().default([]),
    dishTags: text("dish_tags").array().notNull().default([]),
    isPublished: boolean("is_published").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("recipes_doc_code_uidx").on(table.docCode),
    uniqueIndex("recipes_slug_uidx").on(table.slug),
    index("recipes_total_time_idx").on(table.totalTimeMin),
    index("recipes_budget_idx").on(table.budgetTier),
  ]
);

export const recipeIngredients = pgTable(
  "recipe_ingredients",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    recipeId: uuid("recipe_id")
      .notNull()
      .references(() => recipes.id, { onDelete: "cascade" }),
    ingredientId: uuid("ingredient_id")
      .notNull()
      .references(() => ingredients.id, { onDelete: "restrict" }),
    displayGroup: text("display_group").notNull().default("Bahan Utama"),
    quantity: numeric("quantity", { precision: 8, scale: 2 }),
    unit: text("unit"),
    unitType: text("unit_type").notNull(),
    preparationNote: text("preparation_note"),
    isOptional: boolean("is_optional").notNull().default(false),
    isScalable: boolean("is_scalable").notNull().default(true),
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (table) => [
    index("recipe_ingredients_recipe_sort_idx").on(
      table.recipeId,
      table.sortOrder
    ),
    index("recipe_ingredients_ing_idx").on(table.ingredientId),
  ]
);

export const recipeSteps = pgTable(
  "recipe_steps",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    recipeId: uuid("recipe_id")
      .notNull()
      .references(() => recipes.id, { onDelete: "cascade" }),
    stepNumber: integer("step_number").notNull(),
    instruction: text("instruction").notNull(),
    timerSeconds: integer("timer_seconds"),
    timerLabel: text("timer_label"),
    tip: text("tip"),
  },
  (table) => [
    uniqueIndex("recipe_steps_recipe_num_uidx").on(
      table.recipeId,
      table.stepNumber
    ),
  ]
);
