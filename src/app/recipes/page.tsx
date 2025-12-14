import { RecipesView } from '@/components/recipes/recipes-view';
import { CustomRecipeForm } from '@/components/recipes/custom-recipe-form';
import { curatedRecipes, ingredientCatalog } from '@/data';

type RecipesPageProps = {
  searchParams?: { view?: string } | Promise<{ view?: string }>;
};

export default async function RecipesPage({ searchParams }: RecipesPageProps) {
  const resolved = await searchParams;
  const initialTab = typeof resolved?.view === 'string' ? resolved.view : 'cook';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white">Recipes</h1>
        <p className="text-sm text-slate-300">
          Filter by macros, prep time, or tags to narrow down what to cook next.
        </p>
      </div>
      <CustomRecipeForm ingredientCatalog={ingredientCatalog} />
      <RecipesView
        curatedRecipes={curatedRecipes}
        initialTab={initialTab}
      />
    </div>
  );
}
