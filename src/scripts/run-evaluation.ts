import fs from "node:fs";
import path from "node:path";
import { pool } from "@/db";
import { getAllPublishedRecipes } from "@/db/repository";
import { getSeedCorpusRecipes } from "@/ir/corpus-loader";
import { runIrEvaluation } from "@/ir/evaluation";

async function main() {
  let recipes;
  let source = "PostgreSQL";

  try {
    const dbRecipes = await getAllPublishedRecipes();
    if (dbRecipes.length > 0) {
      recipes = dbRecipes;
    } else {
      source = "Seed Corpus (fallback: DB kosong)";
      recipes = getSeedCorpusRecipes();
    }
  } catch {
    source = "Seed Corpus (fallback: DB tidak terjangkau)";
    recipes = getSeedCorpusRecipes();
  }

  console.log(`Menjalankan evaluasi 12 query pada ${recipes.length} dokumen (${source})...`);
  const report = runIrEvaluation(recipes);

  const outDir = path.join(process.cwd(), "dataset");
  fs.mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, "evaluation_results.json");
  fs.writeFileSync(outPath, JSON.stringify(report, null, 2), "utf8");

  console.log("\n=== RINGKASAN EVALUASI 12 QUERY ===");
  console.log(
    `Korpus: ${report.corpusStats.totalDocs} dokumen | Vocab: ${report.corpusStats.vocabularySize} term (raw: ${report.corpusStats.rawVocabularySize}) | Avg tokens/doc: ${report.corpusStats.avgTokensPerDoc}\n`
  );

  for (const m of report.models) {
    console.log(
      `${m.modelKey.padEnd(15)} | P@5=${m.meanPrecisionAt5.toFixed(4)} | P@10=${m.meanPrecisionAt10.toFixed(4)} | R@10=${m.meanRecallAt10.toFixed(4)} | MAP=${m.map.toFixed(4)} | MRR=${m.mrr.toFixed(4)}`
    );
  }
  console.log(`\nHasil disimpan ke: ${outPath}`);
}

main()
  .catch((err) => {
    console.error("Evaluasi IR gagal:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end().catch(() => {});
  });
