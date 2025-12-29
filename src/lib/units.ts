import {
  ConversionPrecision,
  Ingredient,
  IngredientMeasurement,
  Unit,
  UnitConversion,
  UnitDimension,
} from "@/types";

export type ConversionOverrides = Record<string, Record<Unit, UnitConversion>>;

export type ConversionResult =
  | {
      ok: true;
      value: number;
      precision: ConversionPrecision;
      approximate: boolean;
      note?: string;
      unit: Unit;
    }
  | {
      ok: false;
      reason: string;
    };

const BASE_UNIT_BY_DIMENSION: Record<UnitDimension, Unit> = {
  mass: "g",
  volume: "ml",
  count: "pcs",
};

const UNIT_DIMENSION_LOOKUP: Partial<Record<Unit, UnitDimension>> = {
  g: "mass",
  kg: "mass",
  mg: "mass",
  oz: "mass",
  lb: "mass",
  ml: "volume",
  l: "volume",
  fl_oz: "volume",
  cup: "volume",
  tbsp: "volume",
  tsp: "volume",
  bottle: "volume",
  can: "volume",
  pcs: "count",
  clove: "count",
  bulb: "count",
  slice: "count",
  packet: "count",
  dash: "count",
  pinch: "count",
};

const STANDARD_CONVERSIONS: Record<UnitDimension, UnitConversion[]> = {
  mass: [
    { unit: "g", toBase: 1, precision: "exact" },
    { unit: "kg", toBase: 1000, precision: "exact" },
    { unit: "mg", toBase: 0.001, precision: "exact" },
    { unit: "oz", toBase: 28.3495, precision: "approximate", note: "1 oz ≈ 28.35 g" },
    { unit: "lb", toBase: 453.592, precision: "approximate", note: "1 lb ≈ 453.59 g" },
  ],
  volume: [
    { unit: "ml", toBase: 1, precision: "exact" },
    { unit: "l", toBase: 1000, precision: "exact" },
    { unit: "cup", toBase: 240, precision: "approximate", note: "1 cup ≈ 240 ml" },
    { unit: "tbsp", toBase: 15, precision: "approximate", note: "1 tbsp ≈ 15 ml" },
    { unit: "tsp", toBase: 5, precision: "approximate", note: "1 tsp ≈ 5 ml" },
    { unit: "fl_oz", toBase: 30, precision: "approximate", note: "1 fl oz ≈ 30 ml" },
    { unit: "bottle", toBase: 500, precision: "approximate", note: "Default 500 ml bottle" },
    { unit: "can", toBase: 400, precision: "approximate", note: "Standard 400 ml can" },
  ],
  count: [
    { unit: "pcs", toBase: 1, precision: "exact" },
    { unit: "clove", toBase: 1, precision: "exact" },
    { unit: "bulb", toBase: 6, precision: "approximate", note: "1 bulb ≈ 6 cloves" },
    { unit: "slice", toBase: 1, precision: "exact" },
    { unit: "packet", toBase: 1, precision: "exact" },
    { unit: "dash", toBase: 1, precision: "approximate" },
    { unit: "pinch", toBase: 1, precision: "approximate" },
    { unit: "bottle", toBase: 1, precision: "approximate" },
    { unit: "can", toBase: 1, precision: "approximate" },
  ],
};

const INGREDIENT_SPECIFIC_CONVERSIONS: Record<string, UnitConversion[]> = {
  garlic: [
    { unit: "clove", toBase: 5, precision: "approximate", note: "Avg clove ≈ 5 g" },
    { unit: "pcs", toBase: 5, precision: "approximate", note: "Clove weight assumption" },
    { unit: "bulb", toBase: 40, precision: "approximate", note: "1 bulb ≈ 8 cloves" },
  ],
};

const mergeConversions = (
  base: UnitConversion[] = [],
  extras: UnitConversion[] = []
): UnitConversion[] => {
  const map = new Map<Unit, UnitConversion>();
  [...base, ...extras].forEach((entry) => {
    if (!entry.unit) return;
    if (!map.has(entry.unit)) {
      map.set(entry.unit, entry);
    }
  });
  return Array.from(map.values());
};

export const inferMeasurement = (ingredient: Ingredient): IngredientMeasurement => {
  if (ingredient.measurement) return ingredient.measurement;
  const dimension =
    UNIT_DIMENSION_LOOKUP[ingredient.defaultUnit] ?? UNIT_DIMENSION_LOOKUP["pcs"] ?? "count";
  const baseUnit = BASE_UNIT_BY_DIMENSION[dimension];
  return {
    dimension,
    baseUnit,
    conversions: [{ unit: baseUnit, toBase: 1, precision: "exact" }],
  };
};

const resolveMeasurement = (ingredient: Ingredient): IngredientMeasurement => {
  const inferred = inferMeasurement(ingredient);
  const standard = STANDARD_CONVERSIONS[inferred.dimension] ?? [];
  const ingredientSpecific = mergeConversions(
    inferred.conversions,
    INGREDIENT_SPECIFIC_CONVERSIONS[ingredient.id] ?? []
  );
  return {
    ...inferred,
    conversions: mergeConversions(ingredientSpecific, standard),
  };
};

const findConversion = (
  ingredient: Ingredient,
  unit: Unit,
  overrides?: ConversionOverrides
): UnitConversion | undefined => {
  const override = overrides?.[ingredient.id]?.[unit];
  if (override) return override;
  const measurement = resolveMeasurement(ingredient);
  return measurement.conversions?.find((entry) => entry.unit === unit);
};

export const convertToBase = (
  ingredient: Ingredient,
  quantity: number,
  unit: Unit,
  overrides?: ConversionOverrides
): ConversionResult => {
  const measurement = resolveMeasurement(ingredient);
  if (unit === measurement.baseUnit) {
    return { ok: true, value: quantity, precision: "exact", approximate: false, unit };
  }
  const conversion = findConversion(ingredient, unit, overrides);
  if (!conversion) {
    return {
      ok: false,
      reason: `No conversion from ${unit} to ${measurement.baseUnit}`,
    };
  }
  return {
    ok: true,
    value: quantity * conversion.toBase,
    precision: conversion.precision,
    approximate: conversion.precision === "approximate",
    note: conversion.note,
    unit,
  };
};

export const convertFromBase = (
  ingredient: Ingredient,
  baseQuantity: number,
  targetUnit: Unit,
  overrides?: ConversionOverrides
): ConversionResult => {
  const measurement = resolveMeasurement(ingredient);
  if (targetUnit === measurement.baseUnit) {
    return { ok: true, value: baseQuantity, precision: "exact", approximate: false, unit: targetUnit };
  }
  const conversion = findConversion(ingredient, targetUnit, overrides);
  if (!conversion || conversion.toBase === 0) {
    return {
      ok: false,
      reason: `No conversion from ${measurement.baseUnit} to ${targetUnit}`,
    };
  }
  return {
    ok: true,
    value: baseQuantity / conversion.toBase,
    precision: conversion.precision,
    approximate: conversion.precision === "approximate",
    note: conversion.note,
    unit: targetUnit,
  };
};

export const formatApproximate = (value: number, approximate: boolean) =>
  approximate ? `~${value}` : `${value}`;
