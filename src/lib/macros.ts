import { Ingredient, MacroBreakdown, RecipeIngredient } from "@/types";

export const zeroMacros: MacroBreakdown = {
  calories: 0,
  protein: 0,
  carbs: 0,
  fat: 0,
};

const PIECE_TO_GRAMS: Record<string, number> = {
  eggs: 50,
  corn_tortilla: 30,
  banana: 120,
  garlic: 5,
  yellow_onion: 150,
  bell_pepper: 120,
  roma_tomato: 90,
  russet_potato: 210,
  sweet_potato: 180,
  celery: 40,
};

const ML_TO_GRAMS_DENSITY: Record<string, number> = {
  olive_oil: 0.91,
  soy_sauce: 1.02,
  skim_milk: 1.03,
  salsa: 1.05,
};

export const convertToGrams = (
  ingredientId: string,
  amount: number,
  unit: "g" | "ml" | "pcs"
): number => {
  if (unit === "g") return amount;
  if (unit === "pcs") {
    const weight = PIECE_TO_GRAMS[ingredientId] ?? 50;
    return amount * weight;
  }
  const density = ML_TO_GRAMS_DENSITY[ingredientId] ?? 1;
  return amount * density;
};

export const sumMacros = (values: MacroBreakdown[]): MacroBreakdown =>
  values.reduce(
    (acc, curr) => ({
      calories: acc.calories + curr.calories,
      protein: acc.protein + curr.protein,
      carbs: acc.carbs + curr.carbs,
      fat: acc.fat + curr.fat,
    }),
    { ...zeroMacros }
  );

export const scaleMacros = (
  macros: MacroBreakdown,
  factor: number
): MacroBreakdown => ({
  calories: Math.round(macros.calories * factor),
  protein: Math.round(macros.protein * factor * 10) / 10,
  carbs: Math.round(macros.carbs * factor * 10) / 10,
  fat: Math.round(macros.fat * factor * 10) / 10,
});

export const estimateMacrosFromIngredients = (
  ingredients: RecipeIngredient[],
  catalog: Record<string, Ingredient>,
  servings: number
): MacroBreakdown => {
  const totals = ingredients.map((item) => {
    const ingredient = catalog[item.ingredientId];
    if (!ingredient) return zeroMacros;
    const grams = convertToGrams(
      ingredient.id,
      item.amount,
      item.unit
    );
    const factor = grams / 100;
    return {
      calories: ingredient.macrosPer100g.calories * factor,
      protein: ingredient.macrosPer100g.protein * factor,
      carbs: ingredient.macrosPer100g.carbs * factor,
      fat: ingredient.macrosPer100g.fat * factor,
    };
  });
  const perBatch = sumMacros(totals);
  return {
    calories: Math.round(perBatch.calories / servings),
    protein: Math.round((perBatch.protein / servings) * 10) / 10,
    carbs: Math.round((perBatch.carbs / servings) * 10) / 10,
    fat: Math.round((perBatch.fat / servings) * 10) / 10,
  };
};
