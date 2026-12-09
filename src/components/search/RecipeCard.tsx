"use client";

import Link from "next/link";
import { DIETARY_LABELS, EQUIPMENT_LABELS, type RecipeDetail } from "@/domain/types";

type Props = { recipe: RecipeDetail };

export default function RecipeCard({ recipe }: Props) {
  return (
    <article className="recipe-card">
      <div className="recipe-card-image">
        <img src={recipe.imageUrl} alt={recipe.imageAlt} width={800} height={600} loading="lazy" />
      </div>
      <div className="recipe-card-body">
        <h2 className="editorial-title recipe-card-title">{recipe.title}</h2>
        <p className="recipe-card-subtitle">{recipe.subtitle}</p>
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
