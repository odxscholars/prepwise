'use client';

import { useMemo, useState } from 'react';
import { Recipe } from '@/types';
import { usePrepwiseStore } from '@/store/usePrepwiseStore';
import { getUnlockInsights } from '@/lib/unlocks';
import { Tabs, TabOption } from '@/components/ui/tabs';
import { TagFilter } from '@/components/tag-filter';
import { RecipeCard } from '@/components/recipe-card';
import { ingredientMap } from '@/data';

const tabOptions: TabOption[] = [
  { value: 'cook', label: 'Cook now' },
  { value: 'unlock', label: 'Unlockable' },
  { value: 'all', label: 'All recipes' },
];

type RecipesViewProps = {
  curatedRecipes: Recipe[];
  initialTab?: string;
};

const sortOptions = [
  { value: 'match', label: 'Best match' },
  { value: 'protein', label: 'Protein ↓' },
  { value: 'time', label: 'Time ↑' },
];

export const RecipesView = ({
  curatedRecipes,
  initialTab = 'cook',
}: RecipesViewProps) => {
  const pantry = usePrepwiseStore((state) => state.pantry);
  const maxMissing = usePrepwiseStore((state) => state.maxMissing);
  const filters = usePrepwiseStore((state) => state.filters);
  const setFilters = usePrepwiseStore((state) => state.setFilters);
  const resetFilters = usePrepwiseStore((state) => state.resetFilters);
  const userRecipes = usePrepwiseStore((state) => state.userRecipes);
  const customIngredients = usePrepwiseStore((state) => state.customIngredients);
  const conversionOverrides = usePrepwiseStore((state) => state.conversionOverrides);

  const [activeTab, setActiveTab] = useState(initialTab);
  const [sort, setSort] = useState('match');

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

  const listsByTab = {
    cook: unlocks.cookNow,
    unlock: unlocks.unlockable,
    all: [...unlocks.cookNow, ...unlocks.unlockable, ...unlocks.later],
  } as const;

  const baseList = listsByTab[activeTab as keyof typeof listsByTab] ?? listsByTab.cook;

  const availableTags = useMemo(() => {
    const tags = new Set<string>();
    recipePool.forEach((recipe) => recipe.tags.forEach((tag) => tags.add(tag)));
    return Array.from(tags).sort();
  }, [recipePool]);

  const filtered = baseList.filter((recipe) => {
    const meetsProtein =
      recipe.macrosPerServing.protein >= (filters.minProtein ?? 0);
    const meetsTime = filters.maxTime
      ? recipe.estimatedTimeMin <= filters.maxTime
      : true;
    const meetsTags = filters.tags.length
      ? filters.tags.every((tag) => recipe.tags.includes(tag))
      : true;
    return meetsProtein && meetsTime && meetsTags;
  });

  const sorted = [...filtered];
  if (sort === 'protein') {
    sorted.sort(
      (a, b) => b.macrosPerServing.protein - a.macrosPerServing.protein
    );
  } else if (sort === 'time') {
    sorted.sort((a, b) => a.estimatedTimeMin - b.estimatedTimeMin);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Tabs value={activeTab} options={tabOptions} onChange={setActiveTab} />
        <div className="flex items-center gap-2 text-sm">
          <label className="text-slate-300">
            Sort
            <select
              value={sort}
              onChange={(event) => setSort(event.target.value)}
              className="ml-2 rounded-full border border-slate-700 bg-transparent px-3 py-1 text-sm text-white focus:border-amber-400 focus:outline-none"
            >
              {sortOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <div className="grid gap-4 rounded-2xl border border-slate-800 bg-[var(--surface)]/80 p-5 shadow-lg shadow-black/30 md:grid-cols-3">
        <label className="text-sm font-medium text-slate-200">
          Min protein (g)
          <input
            type="number"
            value={filters.minProtein}
            onChange={(event) =>
              setFilters({ minProtein: Number(event.target.value) })
            }
            className="mt-1 w-full rounded-lg border border-slate-700 bg-transparent px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
          />
        </label>
        <label className="text-sm font-medium text-slate-200">
          Max time (min)
          <input
            type="number"
            value={filters.maxTime ?? ''}
            placeholder="Any"
            onChange={(event) =>
              setFilters({
                maxTime: event.target.value
                  ? Number(event.target.value)
                  : null,
              })
            }
            className="mt-1 w-full rounded-lg border border-slate-700 bg-transparent px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
          />
        </label>
        <div className="flex flex-col gap-2 text-sm">
          <span className="font-medium text-slate-200">Tags</span>
          <TagFilter
            tags={availableTags}
            selected={filters.tags}
            onToggle={(tag) =>
              setFilters({
                tags: filters.tags.includes(tag)
                  ? filters.tags.filter((item) => item !== tag)
                  : [...filters.tags, tag],
              })
            }
          />
        </div>
        <button
          type="button"
          onClick={resetFilters}
          className="rounded-full border border-slate-700 px-4 py-2 text-sm font-semibold text-slate-200 hover:border-amber-400 md:col-span-3"
        >
          Reset filters
        </button>
      </div>

      {sorted.length === 0 ? (
        <p className="rounded-2xl border border-slate-800 bg-[var(--surface)]/80 p-6 text-sm text-slate-300">
          No recipes match those filters yet.
        </p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {sorted.map((recipe) => (
            <RecipeCard key={recipe.id} recipe={recipe} />
          ))}
        </div>
      )}
    </div>
  );
};
