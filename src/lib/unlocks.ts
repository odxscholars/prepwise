import { PantryItem, RankedRecipe, Recipe } from "@/types";
import { splitRecipesByMissing } from "@/lib/matching";

export type IngredientUnlockSuggestion = {
  ingredientId: string;
  unlocks: number;
};

export const getUnlockInsights = (
  recipes: Recipe[],
  pantry: PantryItem[],
  maxMissing: number
): {
  cookNow: RankedRecipe[];
  unlockable: RankedRecipe[];
  later: RankedRecipe[];
  bestIngredientsToBuy: IngredientUnlockSuggestion[];
} => {
  const { cookNow, unlockable, later } = splitRecipesByMissing(
    recipes,
    pantry,
    maxMissing
  );

  const bestIngredientsToBuy = computeBestIngredients(unlockable).slice(0, 10);

  return { cookNow, unlockable, later, bestIngredientsToBuy };
};

const computeBestIngredients = (
  unlockable: RankedRecipe[]
): IngredientUnlockSuggestion[] => {
  const counter = unlockable.reduce<Record<string, number>>((acc, recipe) => {
    recipe.missingIngredients.forEach((missing) => {
      acc[missing.ingredientId] = (acc[missing.ingredientId] ?? 0) + 1;
    });
    return acc;
  }, {});

  return Object.entries(counter)
    .map(([ingredientId, unlocks]) => ({ ingredientId, unlocks }))
    .sort((a, b) => b.unlocks - a.unlocks);
};
