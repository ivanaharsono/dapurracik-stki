"use client";

import { useEffect, useState } from "react";
import type { IrEvaluationReport, IrModelSummary } from "@/domain/types";

const METRIC_LABELS = [
  ["meanPrecisionAt5", "Mean P@5"],
  ["meanPrecisionAt10", "Mean P@10"],
  ["meanRecallAt10", "Mean R@10"],
  ["map", "MAP"],
  ["mrr", "MRR"],
] as const;

export default function EvaluationPage() {
  const [report, setReport] = useState<IrEvaluationReport | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/ir/evaluate");
      if (!response.ok) throw new Error("Laporan evaluasi tidak dapat dimuat.");
      setReport(await response.json() as IrEvaluationReport);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Terjadi kesalahan.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  return (
    <main id="main-content" className="page-shell" style={{ paddingBlock: 32 }}>
      <p style={{ color: "var(--accent-tint-text)", fontWeight: 700, margin: "0 0 8px" }}>Evaluasi Information Retrieval</p>
      <h1 className="editorial-title" style={{ margin: "0 0 12px" }}>Pengukuran performa pencarian</h1>
      <p style={{ maxWidth: "65ch", color: "var(--text-secondary)", marginBottom: 24 }}>
        Nilai pada halaman ini dihitung langsung oleh mesin evaluasi dari korpus yang sedang digunakan.
      </p>

      {loading && <div className="partial-panel" role="status">Memuat hasil evaluasi...</div>}
      {error && (
        <div className="error-panel" role="alert" style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
          <span>{error}</span>
          <button type="button" className="secondary-button" onClick={() => void load()}>Coba lagi</button>
        </div>
      )}

      {report && (
        <>
          <section aria-labelledby="dataset-heading" style={{ marginBottom: 24 }}>
            <h2 id="dataset-heading" style={{ fontSize: 20 }}>Karakteristik dataset</h2>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 12 }}>
              {[
                ["Dokumen", report.corpusStats.totalDocs],
                ["Vocabulary", report.corpusStats.vocabularySize],
                ["Raw vocabulary", report.corpusStats.rawVocabularySize],
                ["Rata-rata token/dokumen", report.corpusStats.avgTokensPerDoc],
              ].map(([label, value]) => (
                <div key={String(label)} style={{ border: "1px solid var(--border-hairline)", borderRadius: 12, background: "var(--bg-surface)", padding: 16 }}>
                  <div style={{ color: "var(--text-muted)", fontSize: 13 }}>{label}</div>
                  <strong className="tabular" style={{ fontSize: 24 }}>{value}</strong>
                </div>
              ))}
            </div>
            <p style={{ color: "var(--text-muted)", fontSize: 14, marginTop: 12 }}>
              Vocabulary adalah jumlah term unik setelah preprocessing; raw vocabulary dihitung sebelum stopword dan stemming.
            </p>
          </section>

          <section aria-labelledby="comparison-heading" style={{ marginBottom: 32 }}>
            <h2 id="comparison-heading" style={{ fontSize: 20 }}>Perbandingan empat skenario</h2>
            <div style={{ overflowX: "auto", border: "1px solid var(--border-hairline)", borderRadius: 12, background: "var(--bg-surface)" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 760 }}>
                <thead>
                  <tr>
                    <th style={{ textAlign: "left", padding: 12, borderBottom: "1px solid var(--border-hairline)" }}>Skenario</th>
                    {METRIC_LABELS.map(([, label]) => <th key={label} className="tabular" style={{ textAlign: "right", padding: 12, borderBottom: "1px solid var(--border-hairline)" }}>{label}</th>)}
                    <th className="tabular" style={{ textAlign: "right", padding: 12, borderBottom: "1px solid var(--border-hairline)" }}>Rata-rata hasil</th>
                  </tr>
                </thead>
                <tbody>
                  {report.models.map((model) => (
                    <tr key={model.modelKey}>
                      <td style={{ padding: 12, borderBottom: "1px solid var(--border-hairline)", fontWeight: 700 }}>{model.modelName}</td>
                      {METRIC_LABELS.map(([key, label]) => (
                        <td key={label} className="tabular" style={{ textAlign: "right", padding: 12, borderBottom: "1px solid var(--border-hairline)" }}>{model[key].toFixed(4)}</td>
                      ))}
                      <td className="tabular" style={{ textAlign: "right", padding: 12, borderBottom: "1px solid var(--border-hairline)" }}>{model.avgRetrievedCount.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section aria-labelledby="query-heading">
            <h2 id="query-heading" style={{ fontSize: 20 }}>Detail 12 query pengujian</h2>
            <div style={{ display: "grid", gap: 12 }}>
              {report.models.find((model) => model.modelKey === "VSM")?.perQuery.map((query) => (
                <details key={query.queryId} style={{ border: "1px solid var(--border-hairline)", borderRadius: 12, background: "var(--bg-surface)", padding: 12 }}>
                  <summary style={{ minHeight: 44, cursor: "pointer", fontWeight: 700 }}>
                    {query.queryId} — {query.query}
                  </summary>
                  <p style={{ color: "var(--text-secondary)", margin: "8px 0" }}>{query.description}</p>
                  <p className="tabular" style={{ color: "var(--text-muted)", fontSize: 14 }}>
                    Boolean: {query.booleanQuery} · Relevan: {query.relevantDocCodes.length} dokumen · Ditemukan: {query.retrievedTop10.length ? "Top-10 tersedia" : "Tidak ada"}
                  </p>
                  <div style={{ overflowX: "auto" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 580 }}>
                      <thead>
                        <tr>
                          {["Model", "P@5", "P@10", "R@10", "AP", "RR", "Jumlah retrieval"].map((heading) => (
                            <th key={heading} style={{ textAlign: "left", padding: "8px", borderBottom: "1px solid var(--border-hairline)" }}>{heading}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {report.models.map((model: IrModelSummary) => {
                          const detail = model.perQuery.find((item) => item.queryId === query.queryId);
                          return detail ? (
                            <tr key={model.modelKey}>
                              <td style={{ padding: "8px", borderBottom: "1px solid var(--border-hairline)", fontWeight: 700 }}>{model.modelKey}</td>
                              <td className="tabular" style={{ padding: "8px", borderBottom: "1px solid var(--border-hairline)" }}>{detail.precisionAt5.toFixed(4)}</td>
                              <td className="tabular" style={{ padding: "8px", borderBottom: "1px solid var(--border-hairline)" }}>{detail.precisionAt10.toFixed(4)}</td>
                              <td className="tabular" style={{ padding: "8px", borderBottom: "1px solid var(--border-hairline)" }}>{detail.recallAt10.toFixed(4)}</td>
                              <td className="tabular" style={{ padding: "8px", borderBottom: "1px solid var(--border-hairline)" }}>{detail.averagePrecision.toFixed(4)}</td>
                              <td className="tabular" style={{ padding: "8px", borderBottom: "1px solid var(--border-hairline)" }}>{detail.reciprocalRank.toFixed(4)}</td>
                              <td className="tabular" style={{ padding: "8px", borderBottom: "1px solid var(--border-hairline)" }}>{detail.totalRetrieved}</td>
                            </tr>
                          ) : null;
                        })}
                      </tbody>
                    </table>
                  </div>
                </details>
              ))}
            </div>
          </section>

          <section style={{ marginTop: 24 }} className="partial-panel">
            <h2 style={{ fontSize: 18, marginTop: 0 }}>Batasan evaluasi</h2>
            <p style={{ marginBottom: 0 }}>
              Relevance judgment berisi daftar dokumen relevan untuk 12 query, tetapi tidak membuktikan bahwa seluruh 136 dokumen telah dinilai manual.
              Hasil ini digunakan sebagai benchmark internal dan harus dibaca bersama catatan pada dokumentasi relevance judgment.
            </p>
          </section>
        </>
      )}
    </main>
  );
}
