"use client";

import Link from "next/link";
import {
  DIETARY_LABELS,
  EQUIPMENT_LABELS,
  type IrSearchHit,
  type RankedRecipe,
  type RecipeDetail,
} from "@/domain/types";

type Props =
  | { type: "PANTRY"; result: RankedRecipe }
  | { type: "IR"; result: IrSearchHit };

export default function RecipeCard(props: Props) {
  const recipe: RecipeDetail =
    props.type === "PANTRY" ? props.result.recipe : props.result.recipe;

  return (
    <article className="recipe-card">
      <div className="recipe-card-image">
        <img src={recipe.imageUrl} alt={recipe.imageAlt} width={800} height={600} loading="lazy" />
      </div>
      <div className="recipe-card-body">
        <h2 className="editorial-title recipe-card-title">{recipe.title}</h2>
        <p className="recipe-card-subtitle">{recipe.subtitle}</p>
        {props.type === "PANTRY" && (
          <div className="recipe-card-match">
            {props.result.matchPercentage !== null && (
              <span className={`badge ${props.result.matchPercentage >= 70 ? "badge-match" : ""}`}>
                {props.result.matchPercentage}% bahan tersedia
              </span>
            )}
            <p style={{ margin: "8px 0 0", color: "var(--text-secondary)", fontSize: 14 }}>
              {props.result.matchedCount}/{props.result.totalScoredCount} bahan tersedia
            </p>
            {props.result.missingIngredients.length > 0 && (
              <p style={{ margin: "6px 0 0", color: "var(--text-secondary)", fontSize: 14 }}>
                Belum ada: {props.result.missingIngredients.map((item) => item.canonicalName).join(", ")}
              </p>
            )}
          </div>
        )}
        {props.type === "IR" && (
          <div className="recipe-card-match">
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <span className="badge">Peringkat #{props.result.rank}</span>
              <span className="badge">{props.result.docCode}</span>
              <span className="badge">{props.result.scoreLabel}</span>
            </div>
            {props.result.matchedTerms.length > 0 && (
              <p style={{ margin: "8px 0 0", color: "var(--text-secondary)", fontSize: 14 }}>
                Kata cocok: {props.result.matchedTerms.join(", ")}
              </p>
            )}
            {props.result.termBreakdown.length > 0 && (
              <details style={{ marginTop: 8 }}>
                <summary style={{ cursor: "pointer", minHeight: 44, display: "list-item", alignContent: "center", fontWeight: 700 }}>
                  Rincian perhitungan term
                </summary>
                <div style={{ overflowX: "auto", marginTop: 8 }}>
                  <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                    <thead>
                      <tr>
                        {["Term", "TF dok.", "TF query", "DF", "IDF", "Bobot dok.", "Bobot query", "Kontribusi"].map((heading) => (
                          <th key={heading} style={{ borderBottom: "1px solid var(--border-hairline)", textAlign: "left", padding: "6px 8px", whiteSpace: "nowrap" }}>{heading}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {props.result.termBreakdown.map((item) => (
                        <tr key={item.term}>
                          <td style={{ padding: "6px 8px" }}>{item.term}</td>
                          <td className="tabular" style={{ padding: "6px 8px" }}>{item.tfDoc}</td>
                          <td className="tabular" style={{ padding: "6px 8px" }}>{item.tfQuery}</td>
                          <td className="tabular" style={{ padding: "6px 8px" }}>{item.df}</td>
                          <td className="tabular" style={{ padding: "6px 8px" }}>{item.idf.toFixed(4)}</td>
                          <td className="tabular" style={{ padding: "6px 8px" }}>{item.weightDoc.toFixed(4)}</td>
                          <td className="tabular" style={{ padding: "6px 8px" }}>{item.weightQuery.toFixed(4)}</td>
                          <td className="tabular" style={{ padding: "6px 8px" }}>{item.contribution.toFixed(4)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </details>
            )}
          </div>
        )}
        <p className="tabular recipe-card-meta">
          {recipe.totalTimeMin} mnt · {recipe.equipment.map((item) => EQUIPMENT_LABELS[item]).join(", ")} · Rp{recipe.estimatedCostIdr.toLocaleString("id-ID")}/porsi
        </p>
        <div className="recipe-card-tags">
          {recipe.dietaryTags.map((tag) => <span className="tag" key={tag}>{DIETARY_LABELS[tag]}</span>)}
        </div>
        <Link className="primary-button recipe-card-button" href={`/resep/${recipe.slug}`}>Buka Resep</Link>
      </div>
    </article>
  );
}
