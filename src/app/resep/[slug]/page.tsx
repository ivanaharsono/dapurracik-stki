import { notFound } from "next/navigation";
import RecipeDetailClient from "@/components/recipe/RecipeDetailClient";
import { executeGetRecipeBySlug } from "@/ir/service";

export const dynamic = "force-dynamic";

export default async function RecipePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const recipe = await executeGetRecipeBySlug(slug);
  if (!recipe) notFound();

  return (
    <main id="main-content" className="page-shell recipe-detail-shell" style={{ paddingBlock: 24 }}>
      <RecipeDetailClient recipe={recipe} />
    </main>
  );
}
