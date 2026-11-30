import type { PreprocessingTrace, RecipeDetail } from "@/domain/types";
import { stemIndonesianWord } from "./stemmer";

export const INDONESIAN_STOPWORDS = new Set([
  "yang",
  "dan",
  "di",
  "ke",
  "dari",
  "pada",
  "untuk",
  "dengan",
  "atau",
  "ini",
  "itu",
  "adalah",
  "sebagai",
  "juga",
  "akan",
  "sudah",
  "telah",
  "bisa",
  "dapat",
  "agar",
  "supaya",
  "hingga",
  "sampai",
  "lalu",
  "kemudian",
  "serta",
  "sambil",
  "saat",
  "ketika",
  "oleh",
  "dalam",
  "atas",
  "bawah",
  "antara",
  "lebih",
  "kurang",
  "sangat",
  "paling",
  "sedikit",
  "banyak",
  "semua",
  "seluruh",
  "tiap",
  "setiap",
  "satu",
  "dua",
  "tiga",
  "empat",
  "lima",
  "enam",
  "tujuh",
  "delapan",
  "sembilan",
  "sepuluh",
  "tidak",
  "tak",
  "bukan",
  "jangan",
  "belum",
  "masih",
  "hanya",
  "cuma",
  "saja",
  "pun",
  "lagi",
  "kembali",
  "secara",
  "sebelum",
  "sesudah",
  "setelah",
  "selama",
  "sekitar",
  "seperti",
  "namun",
  "tetapi",
  "tapi",
  "karena",
  "jika",
  "bila",
  "kalau",
  "maupun",
  "yaitu",
  "yakni",
  "buat",
  "bikin",
  "pakai",
  "pake",
  "menit",
  "mnt",
  "detik",
  "dtk",
  "sdm",
  "sdt",
  "buah",
  "butir",
  "siung",
  "lembar",
  "batang",
  "potong",
  "bagian",
  "secukupnya",
  "g",
  "ml",
  "cm",
  "c",
]);

/**
 * Normalisasi sinonim & variasi ejaan lokal Bahasa Indonesia di domain kuliner.
 */
const CULINARY_TEXT_NORMALIZATIONS: Array<[RegExp, string]> = [
  [/\bcabe\b/g, "cabai"],
  [/\blombok\b/g, "cabai"],
  [/\bcengek\b/g, "cabai rawit"],
  [/\bbrambang\b/g, "bawang merah"],
  [/\bbamer\b/g, "bawang merah"],
  [/\bbaput\b/g, "bawang putih"],
  [/\btelor\b/g, "telur"],
  [/\bmie\b/g, "mi"],
  [/\bsereh\b/g, "serai"],
  [/\bloncang\b/g, "daun bawang"],
  [/\bbaso\b/g, "bakso"],
  [/\btoge\b/g, "tauge"],
  [/\bkubis\b/g, "kol"],
  [/\bkunir\b/g, "kunyit"],
  [/\blaos\b/g, "lengkuas"],
  [/\bterung\b/g, "terong"],
  [/\btofu\b/g, "tahu"],
  [/\btempeh\b/g, "tempe"],
  [/\bmerica\b/g, "lada"],
  [/\bsaos\b/g, "saus"],
  [/\bijo\b/g, "hijau"],
  [/\basem\b/g, "asam"],
  [/\bmentimun\b/g, "timun"],
  [/\bketimun\b/g, "timun"],
  [/\bavokad\b/g, "alpukat"],
  [/\bkwetiaw\b/g, "kwetiau"],
  [/\bone[\s-]*pot\b/g, "satupanci"],
  [/\b1\s*panci\b/g, "satupanci"],
  [/\bsatu\s*panci\b/g, "satupanci"],
  [/\brice\s*cooker\b/g, "ricecooker"],
  [/\bair\s*fryer\b/g, "airfryer"],
  [/\btanpa\s*kompor\b/g, "tanpakompor"],
  [/\bno[\s-]*stove\b/g, "tanpakompor"],
  [/\brendah\s*karbo\b/g, "rendahkarbo"],
  [/\blow[\s-]*carb\b/g, "rendahkarbo"],
  [/\bbebas\s*susu\b/g, "bebassusu"],
  [/\bdairy[\s-]*free\b/g, "bebassusu"],
];

export interface PreprocessOptions {
  useNormalization?: boolean;
  useStopwords?: boolean;
  useStemming?: boolean;
}

export function preprocessText(
  raw: string,
  options: PreprocessOptions = {}
): PreprocessingTrace {
  const {
    useNormalization = true,
    useStopwords = true,
    useStemming = true,
  } = options;

  // Stage 1: Case folding
  const caseFolded = raw.toLowerCase();

  // Stage 2: Text normalization (punctuation removal + Indonesian culinary synonym normalization)
  let normalized = caseFolded
    .replace(/°c/g, " ")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\b\d+\b/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (useNormalization) {
    for (const [pattern, replacement] of CULINARY_TEXT_NORMALIZATIONS) {
      normalized = normalized.replace(pattern, replacement);
    }
    normalized = normalized.replace(/\s+/g, " ").trim();
  }

  // Stage 3: Tokenization
  const tokens = normalized
    ? normalized.split(" ").filter((t) => t.length >= 2)
    : [];

  // Stage 4: Stopword removal
  const withoutStopwords = useStopwords
    ? tokens.filter((t) => !INDONESIAN_STOPWORDS.has(t))
    : [...tokens];

  // Stage 5: Stemming
  const stemmed = useStemming
    ? withoutStopwords.map((t) => stemIndonesianWord(t))
    : [...withoutStopwords];

  return {
    raw,
    caseFolded,
    normalized,
    tokens,
    withoutStopwords,
    stemmed,
  };
}

export function buildDocumentText(recipe: RecipeDetail): string {
  const equipmentNames = recipe.equipment
    .map((e) => {
      if (e === "ONE_POT") return "1 panci";
      if (e === "RICE_COOKER") return "rice cooker";
      if (e === "AIR_FRYER") return "air fryer";
      return "tanpa kompor";
    })
    .join(", ");

  const dietaryNames = recipe.dietaryTags
    .map((d) => {
      if (d === "HALAL") return "halal";
      if (d === "VEGETARIAN") return "vegetarian nabati";
      if (d === "DAIRY_FREE") return "bebas susu";
      return "rendah karbo";
    })
    .join(", ");

  const budgetWord =
    recipe.budgetTier === "ECONOMICAL"
      ? "ekonomis hemat murah"
      : recipe.budgetTier === "STANDARD"
        ? "standar"
        : "spesial";

  const ingredientLine = recipe.ingredients
    .map((i) =>
      i.preparationNote
        ? `${i.canonicalName} ${i.preparationNote}`
        : i.canonicalName
    )
    .join(", ");

  const stepsLine = recipe.steps.map((s) => s.instruction).join(" ");

  return [
    recipe.title,
    recipe.subtitle,
    `Bahan: ${ingredientLine}.`,
    `Langkah: ${stepsLine}`,
    `Alat: ${equipmentNames}. Diet: ${dietaryNames}. Budget: ${budgetWord}. Tag: ${recipe.dishTags.join(", ")}.`,
  ].join(" ");
}
