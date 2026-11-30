export interface CanonicalTermEntry {
  slug: string;
  canonicalName: string;
  synonyms: string[];
}

export const INGREDIENT_SYNONYM_MAP: CanonicalTermEntry[] = [
  { slug: "telur", canonicalName: "Telur ayam", synonyms: ["telur", "telor", "telur ayam", "telor ayam"] },
  { slug: "tahu-putih", canonicalName: "Tahu putih", synonyms: ["tahu", "tahu putih", "tofu", "tahu sutra", "tahu kuning"] },
  { slug: "tempe", canonicalName: "Tempe", synonyms: ["tempe", "tempeh"] },
  { slug: "ayam", canonicalName: "Daging ayam", synonyms: ["ayam", "daging ayam", "dada ayam", "paha ayam", "fillet ayam"] },
  { slug: "udang", canonicalName: "Udang kupas", synonyms: ["udang", "udang kupas", "ebi"] },
  { slug: "ikan-tuna", canonicalName: "Ikan tuna kaleng", synonyms: ["tuna", "ikan tuna", "tuna kaleng"] },
  { slug: "sosis", canonicalName: "Sosis ayam", synonyms: ["sosis", "sosis ayam", "sosis sapi"] },
  { slug: "bakso", canonicalName: "Bakso sapi", synonyms: ["bakso", "baso", "bakso sapi", "bakso ayam"] },
  { slug: "kornet", canonicalName: "Kornet sapi", synonyms: ["kornet", "kornet sapi"] },
  { slug: "nasi-putih", canonicalName: "Nasi putih", synonyms: ["nasi", "nasi putih", "nasi dingin", "beras"] },
  { slug: "beras", canonicalName: "Beras", synonyms: ["beras", "beras putih"] },
  { slug: "mi-telur", canonicalName: "Mi telur", synonyms: ["mi", "mie", "mi telur", "mie telur", "mi instan", "mie instan"] },
  { slug: "bihun", canonicalName: "Bihun jagung", synonyms: ["bihun", "soun", "bihun jagung"] },
  { slug: "roti-tawar", canonicalName: "Roti tawar", synonyms: ["roti", "roti tawar", "roti gandum"] },
  { slug: "oat", canonicalName: "Oatmeal instan", synonyms: ["oat", "oatmeal", "havermut"] },
  { slug: "kentang", canonicalName: "Kentang", synonyms: ["kentang", "potato"] },
  { slug: "bawang-merah", canonicalName: "Bawang merah", synonyms: ["bawang merah", "brambang", "bamer"] },
  { slug: "bawang-putih", canonicalName: "Bawang putih", synonyms: ["bawang putih", "baput", "garlic"] },
  { slug: "bawang-bombay", canonicalName: "Bawang bombay", synonyms: ["bawang bombay", "bombay", "bombai"] },
  { slug: "cabai-rawit", canonicalName: "Cabai rawit", synonyms: ["cabai", "cabe", "cabai rawit", "cabe rawit", "lombok", "cengek"] },
  { slug: "cabai-merah", canonicalName: "Cabai merah keriting", synonyms: ["cabai merah", "cabe merah", "cabai keriting", "cabe keriting"] },
  { slug: "daun-bawang", canonicalName: "Daun bawang", synonyms: ["daun bawang", "loncang", "bawang prei"] },
  { slug: "tomat", canonicalName: "Tomat", synonyms: ["tomat", "tomat merah"] },
  { slug: "wortel", canonicalName: "Wortel", synonyms: ["wortel", "carrot"] },
  { slug: "kangkung", canonicalName: "Kangkung", synonyms: ["kangkung", "sayur kangkung"] },
  { slug: "bayam", canonicalName: "Bayam", synonyms: ["bayam", "daun bayam"] },
  { slug: "sawi-hijau", canonicalName: "Sawi hijau", synonyms: ["sawi", "sawi hijau", "caisim", "pakcoy", "pokcoy"] },
  { slug: "kol", canonicalName: "Kol", synonyms: ["kol", "kubis"] },
  { slug: "tauge", canonicalName: "Tauge", synonyms: ["tauge", "toge", "kecambah"] },
  { slug: "buncis", canonicalName: "Buncis", synonyms: ["buncis"] },
  { slug: "jagung-manis", canonicalName: "Jagung manis", synonyms: ["jagung", "jagung manis", "jagung pipil"] },
  { slug: "timun", canonicalName: "Mentimun", synonyms: ["timun", "mentimun", "ketimun"] },
  { slug: "jamur-tiram", canonicalName: "Jamur tiram", synonyms: ["jamur", "jamur tiram", "jamur kancing"] },
  { slug: "pisang", canonicalName: "Pisang matang", synonyms: ["pisang", "pisang kepok", "pisang cavendish"] },
  { slug: "alpukat", canonicalName: "Alpukat", synonyms: ["alpukat", "avokad"] },
  { slug: "kecap-manis", canonicalName: "Kecap manis", synonyms: ["kecap", "kecap manis"] },
  { slug: "kecap-asin", canonicalName: "Kecap asin", synonyms: ["kecap asin", "shoyu"] },
  { slug: "saus-tiram", canonicalName: "Saus tiram", synonyms: ["saus tiram", "saos tiram", "oyster sauce"] },
  { slug: "saus-sambal", canonicalName: "Saus sambal", synonyms: ["saus sambal", "saos sambal", "sambal botol"] },
  { slug: "santan", canonicalName: "Santan", synonyms: ["santan", "santan kental", "santan instan", "kara"] },
  { slug: "susu-cair", canonicalName: "Susu cair", synonyms: ["susu", "susu cair", "susu uht", "dairy", "keju"] },
  { slug: "keju-cheddar", canonicalName: "Keju cheddar", synonyms: ["keju", "keju cheddar", "keju parut"] },
  { slug: "mentega", canonicalName: "Mentega", synonyms: ["mentega", "butter", "margarin"] },
  { slug: "yogurt", canonicalName: "Yogurt plain", synonyms: ["yogurt", "yoghurt"] },
  { slug: "kacang-tanah", canonicalName: "Kacang tanah", synonyms: ["kacang", "kacang tanah", "selai kacang"] },
  { slug: "jahe", canonicalName: "Jahe", synonyms: ["jahe", "jahe segar"] },
  { slug: "kunyit", canonicalName: "Kunyit", synonyms: ["kunyit", "kunir"] },
  { slug: "serai", canonicalName: "Serai", synonyms: ["serai", "sereh"] },
  { slug: "daun-jeruk", canonicalName: "Daun jeruk", synonyms: ["daun jeruk", "daun jeruk purut"] },
  { slug: "daun-salam", canonicalName: "Daun salam", synonyms: ["daun salam"] },
  { slug: "terasi", canonicalName: "Terasi", synonyms: ["terasi", "belacan"] },
  { slug: "jeruk-nipis", canonicalName: "Jeruk nipis", synonyms: ["jeruk nipis", "jeruk limau", "lemon"] },
  { slug: "tepung-terigu", canonicalName: "Tepung terigu", synonyms: ["tepung", "tepung terigu", "terigu"] },
  { slug: "tepung-maizena", canonicalName: "Tepung maizena", synonyms: ["maizena", "tepung maizena"] },
  { slug: "madu", canonicalName: "Madu", synonyms: ["madu"] },
  { slug: "kaldu-jamur", canonicalName: "Kaldu jamur", synonyms: ["kaldu", "kaldu jamur", "kaldu ayam", "penyedap"] },
  { slug: "garam", canonicalName: "Garam", synonyms: ["garam"] },
  { slug: "gula-pasir", canonicalName: "Gula pasir", synonyms: ["gula", "gula pasir", "gula merah"] },
  { slug: "lada-putih", canonicalName: "Lada putih", synonyms: ["lada", "merica", "lada putih", "lada hitam"] },
  { slug: "minyak-goreng", canonicalName: "Minyak goreng", synonyms: ["minyak", "minyak goreng", "minyak sayur"] },
  { slug: "air", canonicalName: "Air", synonyms: ["air", "air matang", "air panas"] },
];

export function cleanText(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;

  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  const curr = new Array<number>(b.length + 1);

  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= b.length; j++) prev[j] = curr[j];
  }
  return prev[b.length];
}

const EXACT_LOOKUP = new Map<string, string>();
for (const entry of INGREDIENT_SYNONYM_MAP) {
  EXACT_LOOKUP.set(entry.slug, entry.slug);
  EXACT_LOOKUP.set(cleanText(entry.canonicalName), entry.slug);
  for (const syn of entry.synonyms) {
    const key = cleanText(syn);
    if (!EXACT_LOOKUP.has(key)) EXACT_LOOKUP.set(key, entry.slug);
  }
}

export function normalizeIngredientTerm(raw: string): string | null {
  const cleaned = cleanText(raw);
  if (!cleaned) return null;

  const exact = EXACT_LOOKUP.get(cleaned);
  if (exact) return exact;

  // Allow fuzzy typo matching for terms of length >= 4
  if (cleaned.length < 4) return null;
  const maxDistance = cleaned.length >= 7 ? 2 : 1;

  let bestSlug: string | null = null;
  let bestDist = Infinity;

  for (const [term, slug] of EXACT_LOOKUP.entries()) {
    if (Math.abs(term.length - cleaned.length) > maxDistance) continue;
    const dist = levenshtein(cleaned, term);
    if (dist <= maxDistance && dist < bestDist) {
      bestDist = dist;
      bestSlug = slug;
    }
  }

  return bestSlug;
}

export function fuzzyWordMatches(queryWord: string, targetText: string): boolean {
  const q = cleanText(queryWord);
  if (!q) return false;
  const target = cleanText(targetText);
  if (target.includes(q)) return true;
  if (q.length < 4) return false;

  const maxDist = q.length >= 7 ? 2 : 1;
  return target
    .split(" ")
    .some((token) => token.length >= 4 && levenshtein(q, token) <= maxDist);
}
