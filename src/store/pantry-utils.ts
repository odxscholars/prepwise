import { Ingredient, PantryItem } from '@/types';
import { ingredientCatalog, ingredientMap } from '@/data';
import { suggestCanonicalIngredientId, UNKNOWN_INGREDIENT_ID } from '@/lib/canonical';

export const createPantryItemId = () => {
  if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.randomUUID) {
    return globalThis.crypto.randomUUID();
  }
  return `pantry_${Math.random().toString(36).slice(2)}_${Date.now()}`;
};

export const resolveIngredientNameWithCustom = (
  ingredientId: string,
  customIngredients: Ingredient[]
) => {
  const custom = customIngredients.find((item) => item.id === ingredientId);
  return custom?.name ?? ingredientMap[ingredientId]?.name ?? 'Unknown ingredient';
};

export const normalizePantryItem = (
  item: Partial<PantryItem> & {
    ingredientId?: string;
    displayName?: string;
    canonicalIngredientId?: string;
    customName?: string;
    name?: string;
  },
  customIngredients: Ingredient[] = []
): PantryItem => {
  const candidateName =
    item.displayName ||
    item.customName ||
    item.name ||
    (item.ingredientId
      ? resolveIngredientNameWithCustom(item.ingredientId, customIngredients)
      : '');
  const trimmedName = candidateName?.trim();
  const combinedCatalog = [...ingredientCatalog, ...customIngredients];
  const canonical =
    item.canonicalIngredientId ||
    item.ingredientId ||
    suggestCanonicalIngredientId(
      trimmedName || candidateName || '',
      combinedCatalog
    );
  const existsInCatalog =
    combinedCatalog.findIndex((ingredient) => ingredient.id === canonical) >= 0;
  const validCanonical = existsInCatalog ? canonical : UNKNOWN_INGREDIENT_ID;
  const parsedQuantity = Number(item.quantity ?? 0);
  return {
    id: item.id ?? createPantryItemId(),
    displayName:
      trimmedName ||
      resolveIngredientNameWithCustom(validCanonical, customIngredients),
    canonicalIngredientId: validCanonical,
    quantity: Number.isFinite(parsedQuantity) ? parsedQuantity : 0,
    unit: (item.unit as PantryItem['unit']) ?? 'g',
    updatedAt: item.updatedAt ?? new Date().toISOString(),
  };
};
