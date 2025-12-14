'use client';

import { useMemo, useState } from 'react';
import { Ingredient, Recipe, RecipeIngredient } from '@/types';
import { usePrepwiseStore } from '@/store/usePrepwiseStore';
import { estimateMacrosFromIngredients } from '@/lib/macros';

const units: Array<'g' | 'ml' | 'pcs'> = ['g', 'ml', 'pcs'];

type CustomRecipeFormProps = {
  ingredientCatalog: Ingredient[];
};

const initialState = {
  title: '',
  servings: 4,
  estimatedTimeMin: 20,
  tagsInput: '',
  stepsInput: '',
  imageUrl: '',
};

export const CustomRecipeForm = ({ ingredientCatalog }: CustomRecipeFormProps) => {
  const [form, setForm] = useState(initialState);
  const [showForm, setShowForm] = useState(false);
  const customIngredients = usePrepwiseStore((state) => state.customIngredients);
  const addUserRecipe = usePrepwiseStore((state) => state.addUserRecipe);

  const combinedIngredients = useMemo(
    () => [...ingredientCatalog, ...customIngredients],
    [ingredientCatalog, customIngredients]
  );

  const [ingredientId, setIngredientId] = useState(
    combinedIngredients[0]?.id ?? ''
  );
  const [ingredientAmount, setIngredientAmount] = useState(150);
  const [ingredientUnit, setIngredientUnit] = useState<'g' | 'ml' | 'pcs'>('g');
  const [ingredients, setIngredients] = useState<
    Array<RecipeIngredient & { key: string }>
  >([]);

  const catalogById = useMemo(
    () =>
      Object.fromEntries(
        combinedIngredients.map((ingredient) => [ingredient.id, ingredient])
      ),
    [combinedIngredients]
  );

  const safeIngredientId = useMemo(() => {
    if (!combinedIngredients.length) {
      return '';
    }
    const exists = combinedIngredients.some(
      (ingredient) => ingredient.id === ingredientId
    );
    return exists ? ingredientId : combinedIngredients[0].id;
  }, [combinedIngredients, ingredientId]);

  const addIngredient = () => {
    const currentId = safeIngredientId;
    if (!currentId) return;
    setIngredients((prev) => [
      ...prev,
      {
        key: `${currentId}-${Date.now()}`,
        ingredientId: currentId,
        amount: ingredientAmount,
        unit: ingredientUnit,
      },
    ]);
  };

  const removeIngredient = (key: string) => {
    setIngredients((prev) => prev.filter((item) => item.key !== key));
  };

  const canSave =
    form.title.trim().length > 0 && ingredients.length > 0 && form.servings > 0;

  const handleSubmit = () => {
    if (!canSave) return;
    const recipeIngredients = ingredients.map((ingredient) => {
      const { key, ...rest } = ingredient;
      void key;
      return rest;
    });
    const macros = estimateMacrosFromIngredients(
      recipeIngredients,
      catalogById,
      form.servings
    );
    const tags = form.tagsInput
      .split(',')
      .map((tag) => tag.trim())
      .filter(Boolean);
    const steps = form.stepsInput
      .split('\n')
      .map((step) => step.trim())
      .filter(Boolean);
    const recipe: Recipe = {
      id: `user_${Date.now()}`,
      title: form.title.trim(),
      source: 'user',
      servings: form.servings,
      estimatedTimeMin: form.estimatedTimeMin,
      tags,
      steps: steps.length ? steps : ['Add your prep steps here.'],
      ingredients: recipeIngredients,
      macrosPerServing: macros,
      imageUrl: form.imageUrl || undefined,
    };
    addUserRecipe(recipe);
    setForm(initialState);
    setIngredients([]);
  };

  return (
    <div className="space-y-4 rounded-2xl border border-slate-800 bg-[var(--surface)]/80 p-6 shadow-lg shadow-black/30">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-wide text-slate-400">Create</p>
          <h2 className="text-2xl font-semibold text-white">Your own recipe</h2>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((prev) => !prev)}
          className="rounded-full border border-slate-600 px-4 py-2 text-sm font-semibold text-white hover:border-amber-400"
        >
          {showForm ? '− Close' : '+ Add recipe'}
        </button>
      </div>
      {!showForm && (
        <p className="text-sm text-slate-400">
          Press “+ Add recipe” to capture your own dish with canonical ingredients, macros, and imagery.
        </p>
      )}
      {showForm && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-black/20 p-4">
            <span className="text-sm text-slate-300">
              Fill in the details below and save when ready. You can close this panel anytime.
            </span>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={!canSave}
              className="rounded-full bg-gradient-to-r from-emerald-500 to-emerald-300 px-5 py-2 text-sm font-semibold text-slate-900 hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Save recipe
            </button>
          </div>
      <div className={`${showForm ? 'grid' : 'hidden'} gap-4 md:grid-cols-2`}>
        <label className="text-xs uppercase tracking-wide text-slate-400">
          Title
          <input
            value={form.title}
            onChange={(event) => setForm({ ...form, title: event.target.value })}
            placeholder="Ex: Sesame Ginger Tofu"
            className="mt-1 w-full rounded-lg border border-slate-700 bg-transparent px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
          />
        </label>
        <label className="text-xs uppercase tracking-wide text-slate-400">
          Image URL (optional)
          <input
            value={form.imageUrl}
            onChange={(event) => setForm({ ...form, imageUrl: event.target.value })}
            placeholder="https://..."
            className="mt-1 w-full rounded-lg border border-slate-700 bg-transparent px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
          />
        </label>
        <label className="text-xs uppercase tracking-wide text-slate-400">
          Servings
          <input
            type="number"
            min={1}
            value={form.servings}
            onChange={(event) =>
              setForm({ ...form, servings: Number(event.target.value) })
            }
            className="mt-1 w-full rounded-lg border border-slate-700 bg-transparent px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
          />
        </label>
        <label className="text-xs uppercase tracking-wide text-slate-400">
          Prep time (min)
          <input
            type="number"
            min={5}
            value={form.estimatedTimeMin}
            onChange={(event) =>
              setForm({ ...form, estimatedTimeMin: Number(event.target.value) })
            }
            className="mt-1 w-full rounded-lg border border-slate-700 bg-transparent px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
          />
        </label>
        <label className="text-xs uppercase tracking-wide text-slate-400 md:col-span-2">
          Tags (comma separated)
          <input
            value={form.tagsInput}
            onChange={(event) => setForm({ ...form, tagsInput: event.target.value })}
            placeholder="high-protein, vegan"
            className="mt-1 w-full rounded-lg border border-slate-700 bg-transparent px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
          />
        </label>
        <label className="text-xs uppercase tracking-wide text-slate-400 md:col-span-2">
          Steps (one per line)
          <textarea
            value={form.stepsInput}
            onChange={(event) => setForm({ ...form, stepsInput: event.target.value })}
            rows={3}
            placeholder="Mix marinade...\nRoast for 20 minutes..."
            className="mt-1 w-full rounded-xl border border-slate-700 bg-transparent px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
          />
        </label>
      </div>
      <div className={`${showForm ? 'space-y-3' : 'hidden'} rounded-2xl border border-slate-800 bg-[var(--surface-muted)]/70 p-4`}>
        <p className="text-sm font-semibold text-white">Ingredients</p>
        <div className="grid gap-2 md:grid-cols-[2fr_1fr_1fr_auto]">
          <select
            value={safeIngredientId}
            onChange={(event) => setIngredientId(event.target.value)}
            className="rounded-lg border border-slate-700 bg-transparent px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
          >
            {combinedIngredients.map((ingredient) => (
              <option key={ingredient.id} value={ingredient.id}>
                {ingredient.name}
              </option>
            ))}
          </select>
          <input
            type="number"
            min={0}
            value={ingredientAmount}
            onChange={(event) => setIngredientAmount(Number(event.target.value))}
            className="rounded-lg border border-slate-700 bg-transparent px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
          />
          <select
            value={ingredientUnit}
            onChange={(event) =>
              setIngredientUnit(event.target.value as 'g' | 'ml' | 'pcs')
            }
            className="rounded-lg border border-slate-700 bg-transparent px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
          >
            {units.map((unit) => (
              <option key={unit} value={unit}>
                {unit}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={addIngredient}
            className="rounded-full border border-slate-700 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-slate-200 hover:border-amber-400"
          >
            Add
          </button>
        </div>
        {ingredients.length === 0 ? (
          <p className="text-xs text-slate-400">No ingredients yet.</p>
        ) : (
          <ul className="space-y-2">
            {ingredients.map((ingredient) => (
              <li
                key={ingredient.key}
                className="flex items-center justify-between rounded-xl border border-slate-800 bg-black/20 px-3 py-2 text-sm text-slate-100"
              >
                <span>
                  {combinedIngredients.find((item) => item.id === ingredient.ingredientId)?.name ??
                    'Ingredient'}{' '}
                  · {ingredient.amount}
                  {ingredient.unit}
                </span>
                <button
                  type="button"
                  className="text-xs uppercase tracking-wide text-rose-300"
                  onClick={() => removeIngredient(ingredient.key)}
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      </>
      )}
    </div>
  );
};
