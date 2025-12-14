'use client';

import { Ingredient } from '@/types';

export type IngredientSearchProps = {
  query: string;
  onQueryChange: (value: string) => void;
  results: Ingredient[];
  onSelect: (ingredient: Ingredient) => void;
};

export const IngredientSearch = ({
  query,
  onQueryChange,
  results,
  onSelect,
}: IngredientSearchProps) => {
  return (
    <div className="space-y-3">
      <input
        value={query}
        onChange={(event) => onQueryChange(event.target.value)}
        placeholder="Search by name or alias"
        className="w-full rounded-xl border border-slate-800 bg-[var(--surface)] px-4 py-2 text-sm text-white shadow-inner shadow-black/20 placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
      />
      {query.length > 0 && (
        <ul className="max-h-48 space-y-1 overflow-y-auto">
          {results.length === 0 && (
            <li className="text-xs text-slate-400">No matches yet. Try another ingredient.</li>
          )}
          {results.map((ingredient) => (
            <li key={ingredient.id}>
              <button
                type="button"
                onClick={() => onSelect(ingredient)}
                className="flex w-full items-center justify-between rounded-lg border border-transparent px-3 py-2 text-left text-sm text-white hover:border-slate-700 hover:bg-[var(--surface-muted)]"
              >
                <div>
                  <p className="font-medium text-white">{ingredient.name}</p>
                  <p className="text-xs uppercase tracking-wide text-slate-400">
                    {ingredient.category}
                  </p>
                </div>
                <span className="text-xs text-amber-300">Add</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
