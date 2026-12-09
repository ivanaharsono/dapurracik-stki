import RecipeSearchClient from "@/components/search/RecipeSearchClient";
import { loadCorpusRecipes } from "@/ir/service";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const initialRecipes = await loadCorpusRecipes();
  return (
    <main id="main-content" className="page-shell">
      <RecipeSearchClient initialRecipes={initialRecipes} />
    </main>
  );
}
