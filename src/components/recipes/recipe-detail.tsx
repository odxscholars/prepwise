'use client';

import { useMemo, useState } from 'react';
import { PantryItem, Recipe } from '@/types';
import { usePrepwiseStore } from '@/store/usePrepwiseStore';
import { scaleMacros } from '@/lib/macros';
import { getMissingIngredients } from '@/lib/matching';
import { MacroPill } from '@/components/macro-pill';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { ingredientMap } from '@/data';

type RecipeDetailProps = {
  recipeId: string;
  curatedRecipes: Recipe[];
};

export const RecipeDetail = ({
  recipeId,
  curatedRecipes,
}: RecipeDetailProps) => {
  const pantry = usePrepwiseStore((state) => state.pantry);
  const userRecipes = usePrepwiseStore((state) => state.userRecipes);
  const removeUserRecipe = usePrepwiseStore((state) => state.removeUserRecipe);
  const customIngredients = usePrepwiseStore((state) => state.customIngredients);
  const router = useRouter();
  const [servings, setServings] = useState<number | null>(null);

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

  const missing = useMemo(() => {
    if (!recipe) return [];
    const scaledRecipe: Recipe = {
      ...recipe,
      servings: effectiveServings,
      ingredients: scaledIngredients,
    };
    return getMissingIngredients(scaledRecipe, pantry);
  }, [recipe, scaledIngredients, pantry, effectiveServings]);

  const pantryByCanonical = useMemo(() => {
    return pantry.reduce<Record<string, PantryItem[]>>((acc, item) => {
      const key = item.canonicalIngredientId;
      acc[key] = acc[key] ?? [];
      acc[key].push(item);
      return acc;
    }, {});
  }, [pantry]);

  const customMap = useMemo(
    () =>
      Object.fromEntries(
        customIngredients.map((ingredient) => [ingredient.id, ingredient])
      ),
    [customIngredients]
  );

  if (!recipe) {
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
        <Image src={heroImage} alt={recipe.title} fill className="object-cover" sizes="(max-width: 768px) 100vw, 960px" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent" />
        <div className="absolute bottom-4 left-4">
          <span className="text-xs uppercase tracking-wide text-amber-200">
            {recipe.source === 'ai'
              ? 'AI generated'
              : recipe.source === 'user'
              ? 'Your recipe'
              : 'Curated favorite'}
          </span>
          <h1 className="text-3xl font-bold text-white">{recipe.title}</h1>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm text-slate-300">
            Ready in {recipe.estimatedTimeMin} min · {recipe.tags.join(', ')}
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
            {Math.round(totalMacros.calories)} cal · P {Math.round(totalMacros.protein)}g · C {Math.round(totalMacros.carbs)}g · F {Math.round(totalMacros.fat)}g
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
          {missing.length > 0 ? (
            <span className="text-xs font-semibold uppercase tracking-wide text-amber-300">
              {missing.length} missing
            </span>
          ) : (
            <span className="text-xs font-semibold uppercase tracking-wide text-emerald-300">
              All stocked
            </span>
          )}
        </div>
        <ul className="mt-4 space-y-2">
          {scaledIngredients.map((ingredient) => {
            const missingEntry = missing.find(
              (item) => item.ingredientId === ingredient.ingredientId
            );
            const matches = pantryByCanonical[ingredient.ingredientId] ?? [];
            const hasMatch = matches.length > 0;
            const label = `${ingredient.amount}${ingredient.unit} · ${
              ingredientMap[ingredient.ingredientId]?.name ??
              customMap[ingredient.ingredientId]?.name ??
              ingredient.ingredientId
            }`;
            return (
              <li
                key={`${ingredient.ingredientId}-${ingredient.amount}`}
                className={`flex flex-col gap-2 rounded-xl border px-3 py-2 text-sm ${
                  hasMatch
                    ? 'border-emerald-400/40 bg-emerald-500/10 text-emerald-100'
                    : missingEntry
                    ? 'border-amber-400 bg-amber-500/10 text-amber-200'
                    : 'border-slate-700 bg-[var(--surface-muted)]/60 text-slate-100'
                }`}
              >
                <div className="flex items-center gap-3">
                  <input type="checkbox" className="h-4 w-4 accent-amber-400" checked={hasMatch && !missingEntry} readOnly />
                  <div className="flex flex-col">
                    <span className="font-medium">{label}</span>
                    {ingredient.optional && (
                      <span className="text-xs uppercase tracking-wide text-slate-300">
                        optional
                      </span>
                    )}
                  </div>
                </div>
                <div className="flex items-center justify-between text-xs">
                  {hasMatch ? (
                    <span className="text-emerald-200">
                      ✅ You have: {matches[0].displayName}
                      {matches.length > 1 && ` +${matches.length - 1} more`}
                    </span>
                  ) : (
                    <span className="text-amber-200">Missing</span>
                  )}
                  {missingEntry && (
                    <span className="text-amber-200">
                      Need {missingEntry.requiredAmount} {missingEntry.unit}
                    </span>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
};
