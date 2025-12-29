'use client';

import Image from 'next/image';
import { useMemo } from 'react';
import { RankedRecipe } from '@/types';
import { MacroPill } from '@/components/macro-pill';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { ingredientMap } from '@/data';
import { usePrepwiseStore } from '@/store/usePrepwiseStore';
import { useRouter } from 'next/navigation';

type RecipeCardProps = {
  recipe: RankedRecipe;
  showMissing?: boolean;
};

export const RecipeCard = ({ recipe, showMissing = true }: RecipeCardProps) => {
  const customIngredients = usePrepwiseStore((state) => state.customIngredients);
  const router = useRouter();
  const customMap = useMemo(
    () =>
      Object.fromEntries(
        customIngredients.map((ingredient) => [ingredient.id, ingredient])
      ),
    [customIngredients]
  );
  const availability = recipe.availability ?? [];
  const requiredShort = availability.filter(
    (entry) => entry.required && entry.status === 'short'
  );
  const shortItems = availability.filter((entry) => entry.status === 'short');
  const missingEntirely = shortItems.filter((entry) => !entry.hasInventory);
  const partialShort = shortItems.filter((entry) => entry.hasInventory);
  const unknownRequired = availability.filter(
    (entry) => entry.required && entry.status === 'unknown'
  );
  const getIngredientName = (id: string) =>
    ingredientMap[id]?.name ?? customMap[id]?.name ?? id;
  const readinessLabel =
    requiredShort.length === 0 && unknownRequired.length === 0
      ? 'Have enough'
      : requiredShort.length > 0
      ? 'Have some, but short'
      : 'Quantity unknown';
  const missingIssueCount = missingEntirely.length + unknownRequired.length;
  const fallbackImage =
    'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=800&q=80';
  const imageUrl =
    recipe.imageUrl ??
    `${fallbackImage}&sig=${encodeURIComponent(recipe.id)}`;

  return (
    <div className="flex h-full flex-col rounded-2xl border border-slate-800 bg-[var(--surface-muted)]/90 p-5 shadow-lg shadow-black/40">
      <div className="relative mb-4 h-40 overflow-hidden rounded-2xl border border-slate-900/40">
        <Image
          src={imageUrl}
          alt={recipe.title}
          fill
          className="object-cover"
          sizes="(max-width: 768px) 100vw, 480px"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent" />
        <span className="absolute bottom-2 left-2 rounded-full border border-white/40 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-white">
          {recipe.source === 'ai'
            ? 'AI idea'
            : recipe.source === 'user'
            ? 'Your recipe'
            : 'Curated'}
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-lg font-semibold text-white">{recipe.title}</h3>
          <Badge variant="outline">{recipe.tags[0] ?? 'meal'}</Badge>
        </div>
        <div className="flex flex-wrap gap-2 text-xs text-slate-400">
          {recipe.tags.map((tag) => (
            <Badge key={tag} variant="outline" className="capitalize">
              {tag}
            </Badge>
          ))}
        </div>
        <p className="text-sm text-slate-300">Ready in {recipe.estimatedTimeMin} min · Makes {recipe.servings} servings</p>
        <MacroPill macros={recipe.macrosPerServing} />
        {showMissing && (
          <div className="space-y-2 rounded-xl border border-dashed border-slate-700 bg-black/20 p-3 text-xs text-slate-200">
            <p className="font-semibold text-white">{readinessLabel}</p>
            {partialShort.length > 0 && (
              <p className="text-amber-200">
                Short:&nbsp;
                {partialShort
                  .map((item) => {
                    const name = getIngredientName(item.ingredientId);
                    if (item.shortBy) {
                      return `${name} (${item.shortBy}${item.unit})`;
                    }
                    return name;
                  })
                  .join(', ')}
              </p>
            )}
            {missingEntirely.length > 0 && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-2">
                <p className="text-rose-200">
                  Not in pantry:&nbsp;
                  {missingEntirely
                    .map((item) => {
                      const label = getIngredientName(item.ingredientId);
                      return item.required ? label : `${label} (optional)`;
                    })
                    .join(', ')}
                </p>
              </div>
            )}
            {unknownRequired.length > 0 && (
              <p className="text-rose-200">
                Unknown:&nbsp;
                {unknownRequired.map((item) => getIngredientName(item.ingredientId)).join(', ')}
              </p>
            )}
            {requiredShort.length === 0 && unknownRequired.length === 0 && (
              <p className="text-emerald-200">All required ingredients covered.</p>
            )}
          </div>
        )}
      </div>
      <div className="mt-4 flex items-center justify-between">
        <p
          className={cn(
            'text-xs font-medium uppercase tracking-wide',
            requiredShort.length === 0 && unknownRequired.length === 0
              ? 'text-emerald-300'
              : 'text-slate-400'
          )}
        >
          {requiredShort.length === 0 && unknownRequired.length === 0
            ? 'Cook now'
            : `${missingIssueCount} missing/unknown item${
                missingIssueCount !== 1 ? 's' : ''
              }`}
        </p>
        <button
          type="button"
          onClick={() => router.push(`/recipes/${recipe.id}`)}
          className="rounded-full bg-gradient-to-r from-amber-500 to-rose-500 px-4 py-2 text-sm font-semibold text-slate-950 shadow transition hover:brightness-110"
        >
          View
        </button>
      </div>
    </div>
  );
};
