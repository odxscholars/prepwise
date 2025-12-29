'use client';

import Link from 'next/link';

import { useMemo } from 'react';
import { Recipe } from '@/types';
import { usePrepwiseStore } from '@/store/usePrepwiseStore';
import { getUnlockInsights } from '@/lib/unlocks';
import { RecipeCard } from '@/components/recipe-card';
import { Slider } from '@/components/ui/slider';
import { ingredientMap } from '@/data';
import { QUICK_ADD_ITEMS } from '@/data/quick-add';
import { Badge } from '@/components/ui/badge';

const SUMMARY_CARDS = [
  { id: 'pantry', label: 'Pantry items' },
  { id: 'cook', label: 'Cook now' },
  { id: 'unlock', label: 'Unlockable' },
];

type DashboardProps = {
  curatedRecipes: Recipe[];
};

export const Dashboard = ({ curatedRecipes }: DashboardProps) => {
  const pantry = usePrepwiseStore((state) => state.pantry);
  const maxMissing = usePrepwiseStore((state) => state.maxMissing);
  const setMaxMissing = usePrepwiseStore((state) => state.setMaxMissing);
  const quickAdd = usePrepwiseStore((state) => state.quickAdd);
  const userRecipes = usePrepwiseStore((state) => state.userRecipes);
  const customIngredients = usePrepwiseStore((state) => state.customIngredients);
  const conversionOverrides = usePrepwiseStore(
    (state) => state.conversionOverrides
  );

  const recipePool = useMemo(
    () => [...userRecipes, ...curatedRecipes],
    [userRecipes, curatedRecipes]
  );

  const unlocks = useMemo(
    () =>
      getUnlockInsights(recipePool, pantry, maxMissing, {
        ingredientCatalog: ingredientMap,
        customIngredients,
        overrides: conversionOverrides,
      }),
    [recipePool, pantry, maxMissing, customIngredients, conversionOverrides]
  );

  const summaryValues: Record<string, number> = {
    pantry: pantry.length,
    cook: unlocks.cookNow.length,
    unlock: unlocks.unlockable.length,
  };

  const pantryEmpty = pantry.length === 0;

  return (
    <div className="space-y-6">
      <section className="flex flex-col gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white">PrepWise</h1>
          <p className="text-sm text-slate-300">
            Track your pantry, see what you can cook today, and plan the next best ingredient to buy.
          </p>
        </div>
        <Slider
          min={1}
          max={8}
          value={maxMissing}
          onChange={setMaxMissing}
          label="Missing ingredient tolerance"
        />
        <div className="grid gap-4 md:grid-cols-3">
          {SUMMARY_CARDS.map((card) => (
            <div
              key={card.id}
              className="rounded-2xl border border-slate-800 bg-[var(--surface-muted)]/70 p-5 shadow-lg shadow-black/40"
            >
              <p className="text-sm text-slate-400">{card.label}</p>
              <p className="text-3xl font-semibold text-white">
                {summaryValues[card.id] ?? 0}
              </p>
            </div>
          ))}
        </div>
      </section>

      {pantryEmpty && (
        <div className="rounded-2xl border border-dashed border-slate-700 bg-[var(--surface)]/80 p-6 text-sm text-slate-300 shadow-lg shadow-black/30">
          <p className="font-semibold text-white">Your pantry is empty.</p>
          <p className="mt-1">
            Add a few staples below to unlock recipe matches instantly.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            {QUICK_ADD_ITEMS.map((item) => (
              <button
                key={item.canonicalIngredientId}
                type="button"
                className="rounded-full border border-slate-700 px-4 py-1 text-sm text-slate-200 hover:border-amber-400 hover:text-white"
                onClick={() =>
                  quickAdd(
                    item.canonicalIngredientId,
                    ingredientMap[item.canonicalIngredientId]?.name ??
                      item.canonicalIngredientId,
                    item.quantity,
                    item.unit
                  )
                }
              >
                {ingredientMap[item.canonicalIngredientId]?.name ?? item.canonicalIngredientId}
              </button>
            ))}
          </div>
        </div>
      )}

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-semibold text-white">Cook Now</h2>
          <Link href="/recipes?view=cook" className="text-sm font-semibold text-amber-300 hover:text-amber-200">
            View all
          </Link>
        </div>
        {unlocks.cookNow.length === 0 ? (
          <p className="rounded-2xl border border-slate-800 bg-[var(--surface)]/80 p-6 text-sm text-slate-300">
            No full matches yet. Add or adjust pantry items to unlock zero-missing recipes.
          </p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {unlocks.cookNow.slice(0, 6).map((recipe) => (
              <RecipeCard key={recipe.id} recipe={recipe} showMissing={false} />
            ))}
          </div>
        )}
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-semibold text-white">
            Unlock with {maxMissing} missing
          </h2>
          <Link href="/recipes?view=unlock" className="text-sm font-semibold text-amber-300 hover:text-amber-200">
            View all
          </Link>
        </div>
        {unlocks.unlockable.length === 0 ? (
          <p className="rounded-2xl border border-slate-800 bg-[var(--surface)]/80 p-6 text-sm text-slate-300">
            No near-misses yet. Use the list below to decide what to grab next from the store.
          </p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {unlocks.unlockable.slice(0, 12).map((recipe) => (
              <RecipeCard key={recipe.id} recipe={recipe} />
            ))}
          </div>
        )}
      </section>

      <section className="space-y-4">
        <div className="flex items-center gap-3">
          <h2 className="text-2xl font-semibold text-white">Best ingredients to buy</h2>
          <Badge variant="outline">Top 10</Badge>
        </div>
        {unlocks.bestIngredientsToBuy.length === 0 ? (
          <p className="rounded-2xl border border-slate-800 bg-[var(--surface)]/80 p-6 text-sm text-slate-300">
            Once you add pantry items we will highlight the most impactful grocery upgrades here.
          </p>
        ) : (
          <ol className="space-y-2 rounded-2xl border border-slate-800 bg-[var(--surface-muted)]/80 p-5 text-sm text-slate-200">
            {unlocks.bestIngredientsToBuy.map((item, index) => (
              <li key={item.ingredientId} className="flex items-center justify-between">
                <span>
                  {index + 1}. {ingredientMap[item.ingredientId]?.name ?? item.ingredientId}
                </span>
                <span className="text-xs uppercase tracking-wide text-slate-400">
                  unlocks {item.unlocks} recipe{item.unlocks > 1 ? 's' : ''}
                </span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
};
