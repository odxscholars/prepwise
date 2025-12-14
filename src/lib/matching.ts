import { MissingIngredient, PantryItem, RankedRecipe, Recipe } from "@/types";

export const normalizeIngredientId = (id: string) => id.trim().toLowerCase();

const pantryToSet = (pantry: PantryItem[]) => {
  return pantry.reduce<Set<string>>((acc, item) => {
    if (item.quantity <= 0) return acc;
    acc.add(normalizeIngredientId(item.canonicalIngredientId));
    return acc;
  }, new Set<string>());
};

export const getMissingIngredients = (
  recipe: Recipe,
  pantry: PantryItem[]
): MissingIngredient[] => {
  const owned = pantryToSet(pantry);
  return recipe.ingredients
    .filter((ingredient) => !ingredient.optional)
    .map((ingredient) => {
      const key = normalizeIngredientId(ingredient.ingredientId);
      if (owned.has(key)) {
        return null;
      }
      return {
        ingredientId: ingredient.ingredientId,
        requiredAmount: Number(ingredient.amount.toFixed(1)),
        unit: ingredient.unit,
      } satisfies MissingIngredient;
    })
    .filter((item): item is MissingIngredient => Boolean(item));
};

export const annotateRecipes = (
  recipes: Recipe[],
  pantry: PantryItem[]
): RankedRecipe[] =>
  recipes.map((recipe) => ({
    ...recipe,
    missingIngredients: getMissingIngredients(recipe, pantry),
  }));

export const rankRecipes = (
  recipes: Recipe[],
  pantry: PantryItem[]
): RankedRecipe[] => {
  const annotated = annotateRecipes(recipes, pantry);
  return annotated.sort((a, b) => {
    const missingDiff = a.missingIngredients.length - b.missingIngredients.length;
    if (missingDiff !== 0) return missingDiff;
    const proteinDiff = b.macrosPerServing.protein - a.macrosPerServing.protein;
    if (proteinDiff !== 0) return proteinDiff;
    const timeDiff = a.estimatedTimeMin - b.estimatedTimeMin;
    if (timeDiff !== 0) return timeDiff;
    return a.title.localeCompare(b.title);
  });
};

export const splitRecipesByMissing = (
  recipes: Recipe[],
  pantry: PantryItem[],
  maxMissing: number
) => {
  const ranked = rankRecipes(recipes, pantry);
  const cookNow = ranked.filter((recipe) => recipe.missingIngredients.length === 0);
  const unlockable = ranked.filter(
    (recipe) =>
      recipe.missingIngredients.length > 0 &&
      recipe.missingIngredients.length <= maxMissing
  );
  const later = ranked.filter(
    (recipe) => recipe.missingIngredients.length > maxMissing
  );
  return { cookNow, unlockable, later };
};
