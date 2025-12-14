export type MacroBreakdown = {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
};

export type Ingredient = {
  id: string;
  name: string;
  aliases: string[];
  category:
    | "protein"
    | "carb"
    | "produce"
    | "dairy"
    | "condiment"
    | "fat"
    | "fruit"
    | "legume"
    | "other";
  defaultUnit: "g" | "ml" | "pcs";
  macrosPer100g: MacroBreakdown;
};

export type PantryItem = {
  id: string;
  displayName: string;
  canonicalIngredientId: string;
  quantity: number;
  unit: "g" | "ml" | "pcs";
  updatedAt: string;
};

export type RecipeIngredient = {
  ingredientId: string;
  amount: number;
  unit: "g" | "ml" | "pcs";
  optional?: boolean;
};

export type RecipeSource = "curated" | "ai" | "user";

export type Recipe = {
  id: string;
  title: string;
  source: RecipeSource;
  servings: number;
  ingredients: RecipeIngredient[];
  steps: string[];
  tags: string[];
  estimatedTimeMin: number;
  macrosPerServing: MacroBreakdown;
  imageUrl?: string;
};

export type MissingIngredient = {
  ingredientId: string;
  requiredAmount: number;
  unit: "g" | "ml" | "pcs";
};

export type RankedRecipe = Recipe & {
  missingIngredients: MissingIngredient[];
};
