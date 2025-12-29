'use client';

import { useMemo, useState } from 'react';
import { Ingredient, IngredientAvailability, PantryItem, Recipe } from '@/types';
import { usePrepwiseStore } from '@/store/usePrepwiseStore';
import { scaleMacros } from '@/lib/macros';
import { MacroPill } from '@/components/macro-pill';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { ingredientMap } from '@/data';
import {
  buildIngredientLookup,
  computePantryPresence,
  computePantryTotals,
  countAvailability,
  evaluateRecipeAvailability,
} from '@/lib/quantities';

type RecipeDetailProps = {
  recipeId: string;
  curatedRecipes: Recipe[];
};

const getIngredientName = (id: string, customMap: Record<string, Ingredient>) =>
  ingredientMap[id]?.name ?? customMap[id]?.name ?? id;

const renderStatusLabel = (entry?: IngredientAvailability) => {
  if (!entry) {
    return <span className="text-xs uppercase tracking-wide text-slate-400">Not tracked</span>;
  }
  if (entry.status === 'enough') {
    return (
      <span className="text-xs uppercase tracking-wide text-emerald-300">
        Have enough
      </span>
    );
  }
  if (entry.status === 'short') {
    return (
      <span className="text-xs uppercase tracking-wide text-amber-300">
        {entry.hasInventory ? 'Short' : 'Missing entirely'}
        {entry.shortBy ? ` (~${entry.shortBy}${entry.unit})` : ''}
      </span>
    );
  }
  return (
    <span className="text-xs uppercase tracking-wide text-rose-300">
      Quantity unknown
    </span>
  );
};

export const RecipeDetail = ({ recipeId, curatedRecipes }: RecipeDetailProps) => {
  const pantry = usePrepwiseStore((state) => state.pantry);
  const userRecipes = usePrepwiseStore((state) => state.userRecipes);
  const removeUserRecipe = usePrepwiseStore((state) => state.removeUserRecipe);
  const customIngredients = usePrepwiseStore((state) => state.customIngredients);
  const conversionOverrides = usePrepwiseStore(
    (state) => state.conversionOverrides
  );
  const maxMissing = usePrepwiseStore((state) => state.maxMissing);
  const router = useRouter();
  const [servings, setServings] = useState<number | null>(null);

  const ingredientLookup = useMemo(
    () => buildIngredientLookup(ingredientMap, customIngredients),
    [customIngredients]
  );
  const pantryTotals = useMemo(
    () => computePantryTotals(pantry, ingredientLookup, conversionOverrides),
    [pantry, ingredientLookup, conversionOverrides]
  );
  const pantryPresence = useMemo(
    () => computePantryPresence(pantry),
    [pantry]
  );
  const pantryByCanonical = useMemo(() => {
    return pantry.reduce<Record<string, PantryItem[]>>((acc, item) => {
      const key = item.canonicalIngredientId;
      acc[key] = acc[key] ?? [];
      acc[key].push(item);
      return acc;
    }, {});
  }, [pantry]);

  const recipe = useMemo(() => {
    const combined = [...userRecipes, ...curatedRecipes];
    return combined.find((entry) => entry.id === recipeId) ?? null;
  }, [userRecipes, curatedRecipes, recipeId]);

  const effectiveServings = servings ?? recipe?.servings ?? 4;
  const factor = recipe ? effectiveServings / recipe.servings : 1;

  const scaledIngredients = useMemo(() => {
    if (!recipe) return [];
    return recipe.ingredients.map((ingredient) => ({
      ...ingredient,
      amount: Number((ingredient.amount * factor).toFixed(1)),
    }));
  }, [recipe, factor]);

  const scaledRecipe = useMemo(() => {
    if (!recipe) return null;
    return {
      ...recipe,
      servings: effectiveServings,
      ingredients: scaledIngredients,
    };
  }, [recipe, effectiveServings, scaledIngredients]);

  const availability: IngredientAvailability[] = useMemo(() => {
    if (!scaledRecipe) return [];
    return evaluateRecipeAvailability(
      scaledRecipe,
      pantryTotals,
      ingredientLookup,
      conversionOverrides,
      pantryPresence
    );
  }, [scaledRecipe, pantryTotals, ingredientLookup, conversionOverrides, pantryPresence]);

  const availabilityCounts = useMemo(
    () => countAvailability(availability, maxMissing),
    [availability, maxMissing]
  );
  const missingEntirely = availability.filter(
    (entry) => entry.status === 'short' && !entry.hasInventory
  );
  const missingRequiredCount = missingEntirely.filter((entry) => entry.required).length;
  const unknownRequired = availability.filter(
    (entry) => entry.required && entry.status === 'unknown'
  );

  const customMap = useMemo<Record<string, Ingredient>>(
    () =>
      Object.fromEntries(
        customIngredients.map((ingredient) => [ingredient.id, ingredient])
      ),
    [customIngredients]
  );

  if (!recipe || !scaledRecipe) {
    return (
      <div className="rounded-2xl border border-slate-800 bg-[var(--surface)]/80 p-6 text-sm text-slate-300">
        Recipe not found. Return to the{' '}
        <Link href="/" className="font-semibold text-amber-300">
          dashboard
        </Link>{' '}
        to refresh suggestions.
      </div>
    );
  }

  const perServingMacros = recipe.macrosPerServing;
  const totalMacros = scaleMacros(recipe.macrosPerServing, effectiveServings);
  const fallbackImage =
    'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=1600&q=80';
  const heroImage = recipe.imageUrl ?? fallbackImage;

  return (
    <div className="space-y-6">
      <div className="relative h-64 w-full overflow-hidden rounded-3xl border border-slate-900/50 shadow-2xl shadow-black/40">
        <Image
          src={heroImage}
          alt={recipe.title}
          fill
          className="object-cover"
          sizes="(max-width: 768px) 100vw, 960px"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent" />
        <div className="absolute bottom-4 left-4">
          <span className="text-xs uppercase tracking-wide text-amber-200">
            {recipe.source === 'user' ? 'Your recipe' : 'Curated favorite'}
          </span>
          <h1 className="text-3xl font-bold text-white">{recipe.title}</h1>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm text-slate-300">
            Ready in {recipe.estimatedTimeMin} min · {recipe.tags.join(', ')}
          </p>
          <p className="text-xs uppercase tracking-wide text-slate-400">
            {availabilityCounts.shortCount === 0 && availabilityCounts.unknownCount === 0
              ? 'Cookable now'
              : `${availabilityCounts.shortCount} short · ${availabilityCounts.unknownCount} unknown`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-sm text-slate-300">
          {recipe.source === 'user' && (
            <button
              type="button"
              onClick={() => {
                removeUserRecipe(recipe.id);
                router.push('/recipes');
              }}
              className="rounded-full border border-rose-500/60 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-rose-200 hover:border-rose-400"
            >
              Delete recipe
            </button>
          )}
          <label className="flex flex-col text-right">
            <span className="text-xs uppercase tracking-wide text-slate-400">
              Servings
            </span>
            <input
              type="range"
              min={2}
              max={12}
              value={effectiveServings}
              onChange={(event) => setServings(Number(event.target.value))}
              className="accent-amber-400"
            />
            <span className="text-lg font-semibold text-white">
              {effectiveServings}
            </span>
          </label>
        </div>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-800 bg-[var(--surface)]/80 p-5 shadow-lg shadow-black/30">
          <h2 className="text-lg font-semibold text-white">Macros per serving</h2>
          <div className="mt-3">
            <MacroPill macros={perServingMacros} />
          </div>
          <p className="mt-4 text-xs uppercase tracking-wide text-slate-400">
            Total for {effectiveServings} servings
          </p>
          <p className="text-sm font-semibold text-white">
            {Math.round(totalMacros.calories)} cal · P {Math.round(totalMacros.protein)}g · C{' '}
            {Math.round(totalMacros.carbs)}g · F {Math.round(totalMacros.fat)}g
          </p>
        </div>
        <div className="rounded-2xl border border-slate-800 bg-[var(--surface)]/80 p-5 shadow-lg shadow-black/30">
          <h2 className="text-lg font-semibold text-white">Steps</h2>
          <ol className="mt-3 space-y-3 text-sm text-slate-200">
            {recipe.steps.map((step, index) => (
              <li key={step} className="flex gap-3">
                <span className="font-semibold text-slate-500">{index + 1}.</span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </div>
      </div>
      <div className="rounded-2xl border border-slate-800 bg-[var(--surface)]/80 p-5 shadow-lg shadow-black/30">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-white">Ingredients</h2>
          {missingEntirely.length === 0 && unknownRequired.length === 0 ? (
            <span className="text-xs font-semibold uppercase tracking-wide text-emerald-300">
              All stocked
            </span>
          ) : (
            <span className="text-xs font-semibold uppercase tracking-wide text-amber-300">
              {missingEntirely.length} missing
              {missingRequiredCount > 0
                ? ` (${missingRequiredCount} required)`
                : ' (optional)'} · {unknownRequired.length} unknown
            </span>
          )}
        </div>
        <ul className="mt-4 space-y-2">
          {scaledRecipe.ingredients.map((ingredientLine) => {
            const availabilityEntry = availability.find(
              (entry) => entry.ingredientId === ingredientLine.ingredientId
            );
            const label = `${ingredientLine.amount}${ingredientLine.unit} · ${getIngredientName(
              ingredientLine.ingredientId,
              customMap
            )}`;
            const hasTrackedEntry =
              (pantryByCanonical[ingredientLine.ingredientId] ?? []).length > 0;

            return (
              <li
                key={`${ingredientLine.ingredientId}-${ingredientLine.unit}`}
                className={`flex items-center justify-between rounded-xl border px-4 py-3 text-sm ${
                  availabilityEntry?.status === 'enough'
                    ? 'border-emerald-400/40 bg-emerald-500/10 text-emerald-100'
                    : availabilityEntry?.status === 'short'
                    ? 'border-amber-400/40 bg-amber-500/5 text-amber-100'
                    : 'border-slate-800 bg-black/20 text-slate-200'
                }`}
              >
                <span>{label}</span>
                {availabilityEntry
                  ? renderStatusLabel(availabilityEntry)
                  : hasTrackedEntry
                  ? renderStatusLabel({
                      ingredientId: ingredientLine.ingredientId,
                      requiredAmount: ingredientLine.amount,
                      unit: ingredientLine.unit,
                      status: 'unknown',
                      required: !ingredientLine.optional,
                      hasInventory: true,
                    } as IngredientAvailability)
                  : renderStatusLabel()}
              </li>
            );
          })}
        </ul>
            {missingEntirely.length > 0 && (
              <div className="mt-4 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-100">
                <p className="text-xs uppercase tracking-wide text-rose-200">
                  Not in pantry
                </p>
                <ul className="mt-2 space-y-1">
                  {missingEntirely.map((entry) => (
                    <li key={entry.ingredientId}>
                      {getIngredientName(entry.ingredientId, customMap)} · needs{' '}
                      {entry.requiredAmount}
                      {entry.unit}
                      {!entry.required ? ' (optional)' : ''}
                    </li>
                  ))}
                </ul>
              </div>
            )}
      </div>
    </div>
  );
};
