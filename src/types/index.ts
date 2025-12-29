export type MacroBreakdown = {
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
};

export type Unit =
  | "g"
  | "kg"
  | "mg"
  | "oz"
  | "lb"
  | "ml"
  | "l"
  | "fl_oz"
  | "cup"
  | "tbsp"
  | "tsp"
  | "pcs"
  | "clove"
  | "bulb"
  | "slice"
  | "can"
  | "bottle"
  | "packet"
  | "pinch"
  | "dash";

export type UnitDimension = "mass" | "volume" | "count";

export type ConversionPrecision = "exact" | "approximate";

export type UnitConversion = {
  unit: Unit;
  toBase: number;
  precision: ConversionPrecision;
  note?: string;
};

export type IngredientMeasurement = {
  dimension: UnitDimension;
  baseUnit: Unit;
  conversions?: UnitConversion[];
};

export type PantryStatus = "ok" | "low" | "unknown";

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
  defaultUnit: Unit;
  macrosPer100g: MacroBreakdown;
  measurement?: IngredientMeasurement;
};

export type PantryItem = {
  id: string;
  displayName: string;
  canonicalIngredientId: string;
  quantity: number;
  unit: Unit;
  updatedAt: string;
  lowThreshold?: {
    quantity: number;
    unit: Unit;
  };
};

export type RecipeIngredient = {
  ingredientId: string;
  amount: number;
  unit: Unit;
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

export type AvailabilityStatus = "enough" | "short" | "unknown";

export type IngredientAvailability = {
  ingredientId: string;
  requiredAmount: number;
  unit: Unit;
  status: AvailabilityStatus;
  availableAmount?: number;
  shortBy?: number;
  approximate?: boolean;
  note?: string;
  required: boolean;
  hasInventory?: boolean;
};

export type RankedRecipe = Recipe & {
  availability: IngredientAvailability[];
  shortCount: number;
  unknownCount: number;
};
