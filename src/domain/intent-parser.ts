import { INDONESIAN_STOPWORDS } from "@/ir/preprocessing";
import {
  cleanText,
  DEFAULT_PANTRY_STAPLE_SET,
  INGREDIENT_SYNONYM_MAP,
  resolveExclusionSlugs,
} from "./synonyms";
import type {
  BudgetTier,
  DietaryTag,
  DurationBucket,
  Equipment,
  ParsedIntent,
} from "./types";

const EXACT_PHRASE_TO_SLUG = new Map<string, string>();
for (const entry of INGREDIENT_SYNONYM_MAP) {
  EXACT_PHRASE_TO_SLUG.set(cleanText(entry.canonicalName), entry.slug);
  for (const syn of entry.synonyms) {
    const cleaned = cleanText(syn);
    if (cleaned && !EXACT_PHRASE_TO_SLUG.has(cleaned)) {
      EXACT_PHRASE_TO_SLUG.set(cleaned, entry.slug);
    }
  }
}

const FILLER_WORDS = new Set([
  "masak",
  "masakan",
  "resep",
  "menu",
  "makan",
  "makanan",
  "cari",
  "ingin",
  "mau",
  "punya",
  "ada",
  "yang",
  "menit",
  "mnt",
  "jam",
  "kurang",
  "bawah",
  "lebih",
  "maksimal",
  "maks",
  "cepat",
  "kilat",
  "hemat",
  "murah",
  "ekonomis",
  "standar",
  "spesial",
  "mewah",
  "halal",
  "vegetarian",
  "vegan",
  "nabati",
  "rendah",
  "karbo",
  "bebas",
  "susu",
  "tanpa",
  "pakai",
  "pake",
  "kompor",
  "panci",
  "kos",
  "anak",
]);

function bucketFromMinutes(minutes: number): DurationBucket {
  if (minutes <= 15) return "UNDER_15";
  if (minutes <= 30) return "UNDER_30";
  return "OVER_30";
}

/**
 * Mengekstrak niat pencarian (durasi, eksklusi bahan/alergen, alat masak, diet, budget,
 * serta bahan pantry & kata kunci tersisa) dari query bahasa alami Bahasa Indonesia.
 */
export function parseSearchIntent(rawQuery: string): ParsedIntent {
  let working = rawQuery.toLowerCase().trim();

  const equipmentSet = new Set<Equipment>();
  const dietarySet = new Set<DietaryTag>();
  const excludeSet = new Set<string>();
  let budget: BudgetTier | null = null;
  let maxTimeMinutes: number | null = null;
  let durationBucket: DurationBucket | null = null;

  // 1. Deteksi alat masak lebih dulu (termasuk "tanpa kompor" agar tidak terbaca sebagai eksklusi)
  const equipmentRules: Array<[RegExp, Equipment]> = [
    [/\b(?:1|satu)\s*panci\b|\bone[\s-]*pot\b/g, "ONE_POT"],
    [/\brice\s*cooker\b|\bmagic\s*com\b/g, "RICE_COOKER"],
    [/\bair[\s-]*fryer\b/g, "AIR_FRYER"],
    [/\btanpa\s*kompor\b|\bno[\s-]*stove\b/g, "NO_STOVE"],
  ];
  for (const [pattern, eq] of equipmentRules) {
    if (pattern.test(working)) {
      equipmentSet.add(eq);
      working = working.replace(pattern, " ");
    }
  }

  // 2. Deteksi filter diet
  const dietaryRules: Array<[RegExp, DietaryTag]> = [
    [/\bhalal\b/g, "HALAL"],
    [/\b(?:vegetarian|vegan|nabati)\b/g, "VEGETARIAN"],
    [/\b(?:bebas\s*susu|dairy[\s-]*free|no\s*dairy|tanpa\s*susu)\b/g, "DAIRY_FREE"],
    [/\b(?:rendah\s*karbo|low[\s-]*carb|keto)\b/g, "LOW_CARB"],
  ];
  for (const [pattern, tag] of dietaryRules) {
    if (pattern.test(working)) {
      dietarySet.add(tag);
      if (tag === "DAIRY_FREE") {
        for (const slug of resolveExclusionSlugs("susu")) excludeSet.add(slug);
      }
      working = working.replace(pattern, " ");
    }
  }

  // 3. Deteksi budget
  if (/\b(?:ekonomis|hemat|murah|anak\s*kos|irit)\b/.test(working)) {
    budget = "ECONOMICAL";
    working = working.replace(/\b(?:ekonomis|hemat|murah|anak\s*kos|irit)\b/g, " ");
  } else if (/\bstandar\b/.test(working)) {
    budget = "STANDARD";
    working = working.replace(/\bstandar\b/g, " ");
  } else if (/\b(?:spesial|mewah|istimewa)\b/.test(working)) {
    budget = "SPECIAL";
    working = working.replace(/\b(?:spesial|mewah|istimewa)\b/g, " ");
  }

  // 4. Deteksi durasi ("< 15 menit", "<= 20 mnt", "di bawah 15 menit", "> 30 menit", "kilat")
  const underTimeMatch = working.match(
    /(?:<=?|kurang\s*dari|di\s*bawah|maks(?:imal)?)\s*(\d{1,3})\s*(?:menit|mnt)\b/
  );
  const plainTimeMatch = working.match(/\b(\d{1,3})\s*(?:menit|mnt)\b/);
  const overTimeMatch = working.match(
    /(?:>=?|lebih\s*dari|di\s*atas)\s*(\d{1,3})\s*(?:menit|mnt)\b/
  );

  if (overTimeMatch) {
    durationBucket = "OVER_30";
    working = working.replace(overTimeMatch[0], " ");
  } else if (underTimeMatch) {
    const mins = Number(underTimeMatch[1]);
    if (Number.isFinite(mins) && mins > 0) {
      maxTimeMinutes = mins;
      durationBucket = bucketFromMinutes(mins);
    }
    working = working.replace(underTimeMatch[0], " ");
  } else if (plainTimeMatch) {
    const mins = Number(plainTimeMatch[1]);
    if (Number.isFinite(mins) && mins > 0) {
      maxTimeMinutes = mins;
      durationBucket = bucketFromMinutes(mins);
    }
    working = working.replace(plainTimeMatch[0], " ");
  } else if (/\b(?:kilat|super\s*cepat|cepat)\b/.test(working)) {
    maxTimeMinutes = 15;
    durationBucket = "UNDER_15";
    working = working.replace(/\b(?:kilat|super\s*cepat|cepat)\b/g, " ");
  }

  // 5. Deteksi eksklusi bahan/alergen ("tanpa santan", "tidak pedas", "bebas kacang", "no dairy")
  if (/\btidak\s*pedas\b/.test(working)) {
    for (const slug of resolveExclusionSlugs("pedas")) excludeSet.add(slug);
    working = working.replace(/\btidak\s*pedas\b/g, " ");
  }

  const exclusionPattern =
    /\b(?:tanpa|bebas|tidak\s*pakai|gak\s*pakai|no|anti)\s+([a-z]+(?:\s+[a-z]+)?)/g;
  working = working.replace(exclusionPattern, (fullMatch, targetPhrase: string) => {
    const words = targetPhrase.trim().split(/\s+/);
    // Coba 2 kata dulu ("daging sapi", "bawang merah"), lalu 1 kata ("santan")
    if (words.length === 2) {
      const twoWordSlugs = resolveExclusionSlugs(`${words[0]} ${words[1]}`);
      if (twoWordSlugs.length > 0) {
        for (const s of twoWordSlugs) excludeSet.add(s);
        return " ";
      }
    }
    const oneWordSlugs = resolveExclusionSlugs(words[0]);
    if (oneWordSlugs.length > 0) {
      for (const s of oneWordSlugs) excludeSet.add(s);
      return words.length === 2 ? ` ${words[1]} ` : " ";
    }
    return fullMatch;
  });

  // 6. Ekstrak bahan pantry & kata kunci tersisa
  const cleanedRemaining = cleanText(working);
  const rawTokens = cleanedRemaining
    ? cleanedRemaining.split(" ").filter(Boolean)
    : [];

  const extractedPantrySet = new Set<string>();
  const keywords: string[] = [];

  for (let i = 0; i < rawTokens.length; i++) {
    const current = rawTokens[i];
    const next = rawTokens[i + 1];

    if (next) {
      const bigram = `${current} ${next}`;
      const bigramSlug = EXACT_PHRASE_TO_SLUG.get(bigram);
      if (
        bigramSlug &&
        !DEFAULT_PANTRY_STAPLE_SET.has(bigramSlug) &&
        !excludeSet.has(bigramSlug)
      ) {
        extractedPantrySet.add(bigramSlug);
        keywords.push(current, next);
        i++;
        continue;
      }
    }

    const unigramSlug = EXACT_PHRASE_TO_SLUG.get(current);
    if (
      unigramSlug &&
      !DEFAULT_PANTRY_STAPLE_SET.has(unigramSlug) &&
      !excludeSet.has(unigramSlug)
    ) {
      extractedPantrySet.add(unigramSlug);
    }

    if (
      current.length >= 2 &&
      !INDONESIAN_STOPWORDS.has(current) &&
      !FILLER_WORDS.has(current)
    ) {
      keywords.push(current);
    }
  }

  return {
    rawQuery,
    keywords,
    maxTimeMinutes,
    durationBucket,
    equipment: Array.from(equipmentSet),
    dietary: Array.from(dietarySet),
    budget,
    excludeIngredientSlugs: Array.from(excludeSet),
    extractedPantrySlugs: Array.from(extractedPantrySet),
  };
}
