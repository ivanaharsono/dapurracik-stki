import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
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
  if (recipes.length !== 136) {
    throw new Error(`Korpus evaluasi harus 136 dokumen, ditemukan ${recipes.length}.`);
  }
  const docCodes = recipes.map((recipe) => recipe.docCode).sort();
  const expectedDocCodes = Array.from({ length: 136 }, (_, index) =>
    `DOC-${String(index + 1).padStart(3, "0")}`
  );
  if (docCodes.join("|") !== expectedDocCodes.join("|")) {
    throw new Error("Korpus evaluasi tidak memiliki rangkaian DOC-001 sampai DOC-136 yang lengkap.");
  }
  let commitHash = "unknown";
  try {
    commitHash = execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
  } catch {
    commitHash = "git metadata unavailable";
  }
  console.log(`Commit: ${commitHash}`);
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
