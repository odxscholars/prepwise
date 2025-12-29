import ingredientsData from "./ingredients.json";
import recipesData from "./recipes.json";
import { Ingredient, Recipe } from "@/types";
import { inferMeasurement } from "@/lib/units";

export const ingredientCatalog: Ingredient[] = (ingredientsData as Ingredient[]).map(
  (ingredient) => ({
    ...ingredient,
    measurement: ingredient.measurement ?? inferMeasurement(ingredient),
  })
);
export const curatedRecipes: Recipe[] = recipesData as Recipe[];

export const ingredientMap: Record<string, Ingredient> = Object.fromEntries(
  ingredientCatalog.map((ingredient) => [ingredient.id, ingredient])
);

export const curatedRecipeMap: Record<string, Recipe> = Object.fromEntries(
  curatedRecipes.map((recipe) => [recipe.id, recipe])
);
