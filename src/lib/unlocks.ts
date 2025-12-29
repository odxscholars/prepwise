import { PantryItem, RankedRecipe, Recipe } from "@/types";
import { RankingOptions, splitRecipesByMissing } from "@/lib/matching";

export type IngredientUnlockSuggestion = {
  ingredientId: string;
  unlocks: number;
};

export const getUnlockInsights = (
  recipes: Recipe[],
  pantry: PantryItem[],
  maxMissing: number,
  options: RankingOptions
): {
  cookNow: RankedRecipe[];
  unlockable: RankedRecipe[];
  later: RankedRecipe[];
  bestIngredientsToBuy: IngredientUnlockSuggestion[];
} => {
  const { cookNow, unlockable, later } = splitRecipesByMissing(
    recipes,
    pantry,
    maxMissing,
    options
  );

  const bestIngredientsToBuy = computeBestIngredients(unlockable).slice(0, 10);

  return { cookNow, unlockable, later, bestIngredientsToBuy };
};

const computeBestIngredients = (
  unlockable: RankedRecipe[]
): IngredientUnlockSuggestion[] => {
  const counter = unlockable.reduce<Record<string, number>>((acc, recipe) => {
    recipe.availability
      .filter((entry) => entry.required && entry.status !== "enough")
      .forEach((entry) => {
        acc[entry.ingredientId] = (acc[entry.ingredientId] ?? 0) + 1;
      });
    return acc;
  }, {});

  return Object.entries(counter)
    .map(([ingredientId, unlocks]) => ({ ingredientId, unlocks }))
    .sort((a, b) => b.unlocks - a.unlocks);
};
