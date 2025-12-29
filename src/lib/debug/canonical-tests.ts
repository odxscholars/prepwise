import { PantryItem, Recipe } from '@/types';
import { ingredientCatalog, ingredientMap } from '@/data';
import { normalizePantryItem } from '@/store/pantry-utils';
import { suggestCanonicalIngredientId } from '@/lib/canonical';
import {
  buildIngredientLookup,
  computePantryTotals,
  evaluateRecipeAvailability,
} from '@/lib/quantities';

const now = () => new Date().toISOString();

const buildPantryItem = (overrides: Partial<PantryItem>): PantryItem => ({
  id: overrides.id ?? `test_${Math.random().toString(36).slice(2)}`,
  displayName: overrides.displayName ?? 'Test item',
  canonicalIngredientId: overrides.canonicalIngredientId ?? 'unknown',
  quantity: overrides.quantity ?? 0,
  unit: overrides.unit ?? 'g',
  updatedAt: overrides.updatedAt ?? now(),
});

export type DebugTestResult = {
  name: string;
  passed: boolean;
  details: string;
};

export const runCanonicalDebugTests = (): DebugTestResult[] => {
  const fuzzyCases = [
    { input: 'Brand X Greek Yogurt 0%', expected: 'greek_yogurt' },
    { input: 'Organic Baby Spinach', expected: 'baby_spinach' },
    { input: 'Large Cage-Free Eggs', expected: 'eggs' },
  ];
  const fuzzyResults = fuzzyCases.map((test) => {
    const received = suggestCanonicalIngredientId(test.input, ingredientCatalog);
    return {
      name: `Fuzzy match → ${test.input}`,
      passed: received === test.expected,
      details: `expected ${test.expected}, got ${received}`,
    };
  });

  const legacyItems = [
    { ingredientId: 'eggs', quantity: 6, unit: 'pcs' },
    { displayName: 'Quick Oats', quantity: 300, unit: 'g' },
  ];
  const migrated = legacyItems.map((item) => normalizePantryItem(item, []));
  const migrationPassed =
    migrated[0].canonicalIngredientId === 'eggs' &&
    migrated[1].canonicalIngredientId === 'rolled_oats';

  const migrationResult: DebugTestResult = {
    name: 'Migration converts legacy pantry items',
    passed: migrationPassed,
    details: JSON.stringify(migrated, null, 2),
  };

  const pantrySample: PantryItem[] = [
    buildPantryItem({
      displayName: 'Brand Chicken',
      canonicalIngredientId: 'chicken_breast',
      quantity: 500,
      unit: 'g',
    }),
    buildPantryItem({
      displayName: 'Brown Rice Co.',
      canonicalIngredientId: 'brown_rice',
      quantity: 400,
      unit: 'g',
    }),
  ];

  const recipe: Recipe = {
    id: 'test_recipe',
    title: 'Chicken Rice Test',
    source: 'curated',
    servings: 2,
    tags: [],
    steps: ['Combine ingredients'],
    estimatedTimeMin: 10,
    ingredients: [
      { ingredientId: 'chicken_breast', amount: 500, unit: 'g' },
      { ingredientId: 'brown_rice', amount: 400, unit: 'g' },
    ],
    macrosPerServing: { calories: 0, protein: 0, carbs: 0, fat: 0 },
  };

  const lookup = buildIngredientLookup(ingredientMap, []);
  const totals = computePantryTotals(pantrySample, lookup, {});
  const availability = evaluateRecipeAvailability(recipe, totals, lookup, {});
  const matchingResult: DebugTestResult = {
    name: 'Matching uses canonical IDs',
    passed: availability.every((entry) => entry.status === 'enough'),
    details: JSON.stringify(availability, null, 2),
  };

  return [...fuzzyResults, migrationResult, matchingResult];
};
