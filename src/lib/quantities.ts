import {
  ConversionPrecision,
  Ingredient,
  IngredientAvailability,
  PantryItem,
  PantryStatus,
  Recipe,
  RecipeIngredient,
  Unit,
} from "@/types";
import {
  ConversionOverrides,
  convertFromBase,
  convertToBase,
  inferMeasurement,
} from "@/lib/units";

export type QuantitySummary = {
  ingredientId: string;
  total?: number;
  precision?: ConversionPrecision;
  approximate?: boolean;
  status: "known" | "unknown";
  reasons: string[];
  contributors: string[];
};

export type PantryStatusResult = {
  itemId: string;
  ingredientId: string;
  status: PantryStatus;
  reason?: string;
  approximate?: boolean;
  total?: number;
  threshold?: number;
  missingConversion?: boolean;
};

export const buildIngredientLookup = (
  baseMap: Record<string, Ingredient>,
  customIngredients: Ingredient[] = []
): Record<string, Ingredient> => {
  const customMap = Object.fromEntries(
    customIngredients.map((ingredient) => [
      ingredient.id,
      {
        ...ingredient,
        measurement: ingredient.measurement ?? inferMeasurement(ingredient),
      },
    ])
  );
  return { ...baseMap, ...customMap };
};

export const computePantryTotals = (
  pantry: PantryItem[],
  ingredientLookup: Record<string, Ingredient>,
  overrides?: ConversionOverrides
): Record<string, QuantitySummary> => {
  const totals: Record<string, QuantitySummary> = {};

  pantry.forEach((item) => {
    const ingredient = ingredientLookup[item.canonicalIngredientId];
    if (!ingredient) return;
    const summary =
      totals[item.canonicalIngredientId] ??
      ({
        ingredientId: item.canonicalIngredientId,
        status: "known",
        reasons: [],
        contributors: [],
      } as QuantitySummary);
    const conversion = convertToBase(ingredient, item.quantity, item.unit, overrides);
    if (!conversion.ok) {
      summary.status = "unknown";
      summary.total = undefined;
      summary.reasons.push(
        `${item.displayName}: ${conversion.reason || "conversion not defined"}`
      );
    } else if (summary.status === "known") {
      summary.total = (summary.total ?? 0) + conversion.value;
      summary.precision = conversion.precision;
      summary.approximate = summary.approximate || conversion.approximate;
    }
    summary.contributors.push(item.id);
    totals[item.canonicalIngredientId] = summary;
  });

  return totals;
};

const convertThresholdToBase = (
  ingredient: Ingredient,
  item: PantryItem,
  overrides?: ConversionOverrides
) => {
  if (!item.lowThreshold) return { ok: false as const, reason: "No threshold configured" };
  return convertToBase(
    ingredient,
    item.lowThreshold.quantity,
    item.lowThreshold.unit as Unit,
    overrides
  );
};

export const evaluatePantryItemStatus = (
  item: PantryItem,
  totals: Record<string, QuantitySummary>,
  ingredientLookup: Record<string, Ingredient>,
  overrides?: ConversionOverrides
): PantryStatusResult => {
  const ingredient = ingredientLookup[item.canonicalIngredientId];
  if (!ingredient) {
    return {
      itemId: item.id,
      ingredientId: item.canonicalIngredientId,
      status: "unknown",
      reason: "Unknown ingredient reference",
    };
  }
  const summary = totals[item.canonicalIngredientId];
  if (!summary || summary.status === "unknown") {
    return {
      itemId: item.id,
      ingredientId: item.canonicalIngredientId,
      status: "unknown",
      reason: summary?.reasons.join(", ") ?? "No quantifiable pantry data",
      missingConversion: true,
    };
  }
  const thresholdConversion = convertThresholdToBase(ingredient, item, overrides);
  if (!thresholdConversion.ok) {
    return {
      itemId: item.id,
      ingredientId: item.canonicalIngredientId,
      status: item.lowThreshold ? "unknown" : "ok",
      reason: thresholdConversion.reason,
      missingConversion: true,
      total: summary.total,
    };
  }
  if (summary.total === undefined) {
    return {
      itemId: item.id,
      ingredientId: item.canonicalIngredientId,
      status: "unknown",
      reason: "No total quantity available",
      missingConversion: true,
    };
  }
  const low = summary.total < thresholdConversion.value;
  return {
    itemId: item.id,
    ingredientId: item.canonicalIngredientId,
    status: low ? "low" : "ok",
    approximate: summary.approximate || thresholdConversion.precision === "approximate",
    total: summary.total,
    threshold: thresholdConversion.value,
  };
};

const convertRequirement = (
  ingredient: Ingredient,
  recipeIngredient: RecipeIngredient,
  overrides?: ConversionOverrides
) =>
  convertToBase(
    ingredient,
    recipeIngredient.amount,
    recipeIngredient.unit,
    overrides
  );

const formatAvailability = (
  recipeIngredient: RecipeIngredient,
  status: IngredientAvailability["status"],
  requiredBase?: number,
  availableBase?: number,
  ingredient?: Ingredient,
  overrides?: ConversionOverrides,
  approximate?: boolean,
  note?: string,
  hasInventory = true
): IngredientAvailability => {
  let shortBy: number | undefined;
  let availableAmount: number | undefined;
  if (ingredient && availableBase !== undefined) {
    const availableConversion = convertFromBase(
      ingredient,
      availableBase,
      recipeIngredient.unit,
      overrides
    );
    if (availableConversion.ok) {
      availableAmount = Number(availableConversion.value.toFixed(2));
    }
  }
  if (
    status === "short" &&
    ingredient &&
    requiredBase !== undefined &&
    availableBase !== undefined
  ) {
    const diff = requiredBase - availableBase;
    const shortConversion = convertFromBase(
      ingredient,
      diff,
      recipeIngredient.unit,
      overrides
    );
    if (shortConversion.ok) {
      shortBy = Number(shortConversion.value.toFixed(2));
      approximate = approximate || shortConversion.approximate;
    }
  }
  return {
    ingredientId: recipeIngredient.ingredientId,
    requiredAmount: recipeIngredient.amount,
    unit: recipeIngredient.unit,
    status,
    availableAmount,
    shortBy,
    approximate,
    note,
    required: !recipeIngredient.optional,
    hasInventory,
  };
};

export const evaluateRecipeAvailability = (
  recipe: Recipe,
  totals: Record<string, QuantitySummary>,
  ingredientLookup: Record<string, Ingredient>,
  overrides?: ConversionOverrides,
  pantryPresence?: Record<string, boolean>
): IngredientAvailability[] => {
  return recipe.ingredients.map((ingredientLine) => {
    const ingredient = ingredientLookup[ingredientLine.ingredientId];
    if (!ingredient) {
      return formatAvailability(
        ingredientLine,
        "unknown",
        undefined,
        undefined,
        undefined,
        overrides,
        false,
        "Unknown ingredient",
        hasPantryEntry
      );
    }
    const requirement = convertRequirement(ingredient, ingredientLine, overrides);
    if (!requirement.ok) {
      return formatAvailability(
        ingredientLine,
        "unknown",
        undefined,
        undefined,
        ingredient,
        overrides,
        false,
        requirement.reason,
        hasPantryEntry
      );
    }
    const hasPantryEntry =
      pantryPresence?.[ingredientLine.ingredientId] ?? false;
    const summary = totals[ingredientLine.ingredientId];
    if (!hasPantryEntry) {
      return formatAvailability(
        ingredientLine,
        "short",
        requirement.value,
        0,
        ingredient,
        overrides,
        requirement.approximate,
        requirement.note,
        false
      );
    }
    if (!summary || summary.status === "unknown" || summary.total === undefined) {
      return formatAvailability(
        ingredientLine,
        "unknown",
        requirement.value,
        undefined,
        ingredient,
        overrides,
        summary?.approximate,
        summary?.reasons.join(", "),
        hasPantryEntry
      );
    }
    const available = summary.total;
    if (available >= requirement.value) {
      return formatAvailability(
        ingredientLine,
        "enough",
        requirement.value,
        available,
        ingredient,
        overrides,
        summary.approximate || requirement.approximate,
        requirement.note,
        hasPantryEntry
      );
    }
      return formatAvailability(
        ingredientLine,
        "short",
        requirement.value,
        available,
        ingredient,
        overrides,
        true,
        requirement.note,
        hasPantryEntry
      );
  });
};

export const countAvailability = (
  availability: IngredientAvailability[],
  maxMissing: number
) => {
  const requiredItems = availability.filter((entry) => entry.required);
  const shortCount = requiredItems.filter((entry) => entry.status === "short").length;
  const unknownCount = requiredItems.filter((entry) => entry.status === "unknown").length;
  const cookable = shortCount === 0 && unknownCount === 0;
  const unlockable = cookable
    ? true
    : shortCount + unknownCount > 0 && shortCount + unknownCount <= maxMissing;
  return {
    shortCount,
    unknownCount,
    cookable,
    unlockable,
  };
};

export const computePantryPresence = (pantry: PantryItem[]) =>
  pantry.reduce<Record<string, boolean>>((acc, item) => {
    if (item.quantity > 0) {
      acc[item.canonicalIngredientId] = true;
    }
    return acc;
  }, {});
