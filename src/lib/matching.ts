import { Ingredient, PantryItem, RankedRecipe, Recipe } from "@/types";
import {
  QuantitySummary,
  buildIngredientLookup,
  computePantryPresence,
  computePantryTotals,
  countAvailability,
  evaluateRecipeAvailability,
} from "@/lib/quantities";
import { ConversionOverrides } from "@/lib/units";

export type RankingOptions = {
  ingredientCatalog: Record<string, Ingredient>;
  customIngredients: Ingredient[];
  overrides?: ConversionOverrides;
};

const annotateRecipes = (
  recipes: Recipe[],
  totals: Record<string, QuantitySummary>,
  ingredientLookup: Record<string, Ingredient>,
  overrides: ConversionOverrides | undefined,
  maxMissing: number,
  pantryPresence: Record<string, boolean>
): RankedRecipe[] =>
  recipes.map((recipe) => {
    const availability = evaluateRecipeAvailability(
      recipe,
      totals,
      ingredientLookup,
      overrides,
      pantryPresence
    );
    const counts = countAvailability(availability, maxMissing);
    return {
      ...recipe,
      availability,
      shortCount: counts.shortCount,
      unknownCount: counts.unknownCount,
    };
  });

const rankRecipes = (recipes: RankedRecipe[]) =>
  [...recipes].sort((a, b) => {
    const shortDiff = a.shortCount - b.shortCount;
    if (shortDiff !== 0) return shortDiff;
    const unknownDiff = a.unknownCount - b.unknownCount;
    if (unknownDiff !== 0) return unknownDiff;
    const proteinDiff = b.macrosPerServing.protein - a.macrosPerServing.protein;
    if (proteinDiff !== 0) return proteinDiff;
    const timeDiff = a.estimatedTimeMin - b.estimatedTimeMin;
    if (timeDiff !== 0) return timeDiff;
    return a.title.localeCompare(b.title);
  });

export const splitRecipesByMissing = (
  recipes: Recipe[],
  pantry: PantryItem[],
  maxMissing: number,
  options: RankingOptions
) => {
  const ingredientLookup = buildIngredientLookup(
    options.ingredientCatalog,
    options.customIngredients
  );
  const totals = computePantryTotals(pantry, ingredientLookup, options.overrides);
  const pantryPresence = computePantryPresence(pantry);
  const annotated = annotateRecipes(
    recipes,
    totals,
    ingredientLookup,
    options.overrides,
    maxMissing,
    pantryPresence
  );
  const ranked = rankRecipes(annotated);
  const cookNow = ranked.filter(
    (recipe) => recipe.shortCount === 0 && recipe.unknownCount === 0
  );
  const unlockable = ranked.filter(
    (recipe) =>
      (recipe.shortCount > 0 || recipe.unknownCount > 0) &&
      recipe.shortCount + recipe.unknownCount <= maxMissing
  );
  const later = ranked.filter(
    (recipe) => recipe.shortCount + recipe.unknownCount > maxMissing
  );
  return { cookNow, unlockable, later, totals, ingredientLookup };
};
