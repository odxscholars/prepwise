'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Ingredient, PantryItem } from '@/types';
import { usePrepwiseStore } from '@/store/usePrepwiseStore';
import { ingredientMap } from '@/data';
import { QUICK_ADD_ITEMS } from '@/data/quick-add';
import {
  resolveIngredientName,
  suggestCanonicalIngredientId,
  UNKNOWN_INGREDIENT_ID,
} from '@/lib/canonical';

const units: Array<'g' | 'ml' | 'pcs'> = ['g', 'ml', 'pcs'];

const categoryIcons: Record<string, string> = {
  protein: '🍗',
  carb: '🍚',
  produce: '🥦',
  dairy: '🧀',
  condiment: '🧂',
  fat: '🥑',
  fruit: '🍓',
  legume: '🫘',
  other: '🍽️',
};

const filterIngredients = (ingredients: Ingredient[], query: string) => {
  if (!query) return ingredients.slice(0, 8);
  const normalized = query.toLowerCase();
  return ingredients
    .filter((ingredient) => {
      const values = [ingredient.name, ingredient.id, ...ingredient.aliases];
      return values.some((value) => value.toLowerCase().includes(normalized));
    })
    .slice(0, 8);
};

const createIngredientId = (name: string) =>
  `custom_${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')}_${Date.now()}`;

type PantryViewProps = {
  ingredients: Ingredient[];
};

export const PantryView = ({ ingredients }: PantryViewProps) => {
  const pantry = usePrepwiseStore((state) => state.pantry);
  const createPantryItem = usePrepwiseStore((state) => state.createPantryItem);
  const updatePantryItem = usePrepwiseStore((state) => state.updatePantryItem);
  const removePantryItem = usePrepwiseStore((state) => state.removePantryItem);
  const remapPantryItem = usePrepwiseStore((state) => state.remapPantryItem);
  const quickAdd = usePrepwiseStore((state) => state.quickAdd);
  const customIngredients = usePrepwiseStore((state) => state.customIngredients);
  const addCustomIngredient = usePrepwiseStore((state) => state.addCustomIngredient);

  const [productName, setProductName] = useState('');
  const [quantityInput, setQuantityInput] = useState('150');
  const [unit, setUnit] = useState<'g' | 'ml' | 'pcs'>('g');
  const [manualCanonicalId, setManualCanonicalId] = useState<string | null>(null);
  const [mappingQuery, setMappingQuery] = useState('');

  const [showAddPanel, setShowAddPanel] = useState(false);
  const [showIngredientCreatorPanel, setShowIngredientCreatorPanel] = useState(false);
  const [tableSearch, setTableSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | Ingredient['category']>('all');
  const [sortField, setSortField] = useState<'name' | 'updated' | 'quantity'>('name');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');
  const [remappingId, setRemappingId] = useState<string | null>(null);
  const [remapQuery, setRemapQuery] = useState('');
  const [newIngredientName, setNewIngredientName] = useState('');
  const [newIngredientCategory, setNewIngredientCategory] =
    useState<Ingredient['category']>('other');
  const [newIngredientUnit, setNewIngredientUnit] =
    useState<'g' | 'ml' | 'pcs'>('g');
  const [newIngredientMacros, setNewIngredientMacros] = useState({
    calories: 0,
    protein: 0,
    carbs: 0,
    fat: 0,
  });
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastVisible, setToastVisible] = useState(false);
  const toastHideRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toastRemoveRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const combinedIngredients = useMemo(
    () => [...ingredients, ...customIngredients],
    [ingredients, customIngredients]
  );

  const customIngredientMap = useMemo(
    () =>
      Object.fromEntries(
        customIngredients.map((ingredient) => [ingredient.id, ingredient])
      ),
    [customIngredients]
  );

  const suggestedCanonicalId = useMemo(
    () => suggestCanonicalIngredientId(productName, combinedIngredients),
    [productName, combinedIngredients]
  );
  const canonicalIngredientId =
    manualCanonicalId ?? suggestedCanonicalId ?? UNKNOWN_INGREDIENT_ID;

  useEffect(() => {
    return () => {
      if (toastHideRef.current) {
        clearTimeout(toastHideRef.current);
      }
      if (toastRemoveRef.current) {
        clearTimeout(toastRemoveRef.current);
      }
    };
  }, []);

  const getIngredientMeta = (id: string) => customIngredientMap[id] ?? ingredientMap[id];
  const getIngredientName = (id: string) =>
    getIngredientMeta(id)?.name ?? resolveIngredientName(id);

  const pantryWithMeta = pantry.map((item) => ({
    ...item,
    meta: getIngredientMeta(item.canonicalIngredientId),
  }));

  const unmatchedItems = pantryWithMeta.filter(
    (item) => !item.meta || item.canonicalIngredientId === UNKNOWN_INGREDIENT_ID
  );

  const catalogCategories = useMemo(() => {
    const set = new Set<Ingredient['category']>();
    combinedIngredients.forEach((ingredient) => set.add(ingredient.category));
    return Array.from(set).sort();
  }, [combinedIngredients]);

  const filteredPantry = pantryWithMeta.filter((item) => {
    const matchesSearch = tableSearch
      ? item.displayName.toLowerCase().includes(tableSearch.toLowerCase())
      : true;
    const category = item.meta?.category ?? 'other';
    const matchesCategory =
      categoryFilter === 'all' || category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  const sortedPantry = [...filteredPantry].sort((a, b) => {
    const direction = sortDirection === 'asc' ? 1 : -1;
    if (sortField === 'name') {
      return a.displayName.localeCompare(b.displayName) * direction;
    }
    if (sortField === 'quantity') {
      return (a.quantity - b.quantity) * direction;
    }
    const timeA = new Date(a.updatedAt).getTime();
    const timeB = new Date(b.updatedAt).getTime();
    return (timeA - timeB) * direction;
  });

  const resetForm = () => {
    setProductName('');
    setQuantityInput('150');
    setUnit('g');
    setMappingQuery('');
    setManualCanonicalId(null);
  };

  const handleSave = () => {
    const trimmedQuantity = quantityInput.trim();
    const parsedQuantity = Number(trimmedQuantity);
    if (!trimmedQuantity || Number.isNaN(parsedQuantity) || parsedQuantity <= 0) {
      return;
    }
    const trimmedName = productName.trim();
    createPantryItem({
      displayName: trimmedName || getIngredientName(canonicalIngredientId),
      canonicalIngredientId,
      quantity: parsedQuantity,
      unit,
    });
    triggerToast(`${trimmedName || getIngredientName(canonicalIngredientId)} saved to pantry`);
    resetForm();
  };

  const handleCreateIngredient = () => {
    if (!newIngredientName.trim()) return;
    const newId = createIngredientId(newIngredientName);
    const ingredient: Ingredient = {
      id: newId,
      name: newIngredientName.trim(),
      aliases: [],
      category: newIngredientCategory,
      defaultUnit: newIngredientUnit,
      macrosPer100g: {
        calories: Number(newIngredientMacros.calories) || 0,
        protein: Number(newIngredientMacros.protein) || 0,
        carbs: Number(newIngredientMacros.carbs) || 0,
        fat: Number(newIngredientMacros.fat) || 0,
      },
    };
    addCustomIngredient(ingredient);
    setManualCanonicalId(newId);
    setMappingQuery(ingredient.name);
    setShowIngredientCreatorPanel(false);
    setShowAddPanel(true);
    setUnit(ingredient.defaultUnit);
    setNewIngredientName('');
    setNewIngredientMacros({ calories: 0, protein: 0, carbs: 0, fat: 0 });
  };

  const triggerToast = (message: string) => {
    setToastMessage(message);
    setToastVisible(true);
    if (toastHideRef.current) {
      clearTimeout(toastHideRef.current);
    }
    if (toastRemoveRef.current) {
      clearTimeout(toastRemoveRef.current);
    }
    toastHideRef.current = setTimeout(() => setToastVisible(false), 2400);
    toastRemoveRef.current = setTimeout(() => setToastMessage(null), 3200);
  };

  const handleQuickAdd = (
    canonicalId: string,
    quantity: number,
    quickUnit: PantryItem['unit']
  ) => {
    const ingredientLabel = getIngredientName(canonicalId);
    quickAdd(canonicalId, ingredientLabel, quantity, quickUnit);
    triggerToast(`${ingredientLabel} saved to pantry`);
  };

  const mappingOptions = useMemo(
    () => filterIngredients(combinedIngredients, mappingQuery),
    [combinedIngredients, mappingQuery]
  );

  const remapOptions = useMemo(
    () => filterIngredients(combinedIngredients, remapQuery),
    [combinedIngredients, remapQuery]
  );

  const renderMappingList = (
    options: Ingredient[],
    onSelect: (ingredient: Ingredient) => void
  ) => {
    if (!options.length) {
      return (
        <div className="rounded-2xl border border-slate-800 bg-black/30 px-3 py-2 text-xs text-slate-400">
          No matches yet. Try another search.
        </div>
      );
    }
    return (
      <ul className="max-h-40 overflow-y-auto rounded-2xl border border-slate-800 bg-black/30 p-2 text-sm">
        {options.map((ingredient) => (
          <li key={ingredient.id}>
            <button
              type="button"
              onClick={() => onSelect(ingredient)}
              className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-slate-200 hover:bg-white/10"
            >
              <span>{ingredient.name}</span>
              <span className="text-xs uppercase tracking-wide text-slate-500">
                {ingredient.category}
              </span>
            </button>
          </li>
        ))}
      </ul>
    );
  };

  const scrollToUnmatched = () => {
    if (!unmatchedItems.length) return;
    const first = unmatchedItems[0];
    const el = document.getElementById(`pantry-row-${first.id}`);
    el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setRemappingId(first.id);
  };

  return (
    <>
      <div className="space-y-6">
        {unmatchedItems.length > 0 && (
          <div className="rounded-2xl border border-amber-400/40 bg-amber-500/10 p-4 text-sm text-amber-100">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p>Some pantry items need canonical mapping. Fix them to unlock accurate matches.</p>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={scrollToUnmatched}
                  className="rounded-full border border-amber-300 px-4 py-1 text-xs font-semibold uppercase tracking-wide hover:border-white/80 hover:text-white"
                >
                  Fix unmatched
                </button>
                <button
                  type="button"
                  onClick={() => setShowIngredientCreatorPanel(true)}
                  className="rounded-full border border-amber-200/60 px-4 py-1 text-xs font-semibold uppercase tracking-wide text-amber-200 hover:border-white/80 hover:text-white"
                >
                  + Add canonical ingredient
                </button>
              </div>
            </div>
          </div>
        )}
        <div className="space-y-6">
        <div className="rounded-2xl border border-slate-800 bg-[var(--surface)]/80 p-6 shadow-lg shadow-black/30">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-xs uppercase tracking-wide text-slate-400">Pantry capture</p>
              <h2 className="text-2xl font-semibold text-white">Track branded products</h2>
              <p className="text-sm text-slate-400">
                Log the exact product, then map it to a canonical ingredient so recipes stay accurate.
              </p>
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddPanel((prev) => !prev)}
                className="rounded-full border border-slate-600 px-4 py-2 text-sm font-semibold text-white transition hover:border-amber-400 hover:text-amber-200"
              >
                {showAddPanel ? '− Close panel' : '+ Add product'}
              </button>
              <button
                type="button"
                onClick={() => setShowIngredientCreatorPanel((prev) => !prev)}
                className="rounded-full border border-slate-600 px-4 py-2 text-sm font-semibold text-white transition hover:border-emerald-400 hover:text-emerald-200"
              >
                {showIngredientCreatorPanel ? '− Close ingredient panel' : '+ New ingredient'}
              </button>
            </div>
          </div>
          {showAddPanel ? (
            <div className="mt-4 space-y-4">
              <label className="text-xs uppercase tracking-wide text-slate-400">
                Product name
                <input
                  value={productName}
                  onChange={(event) => {
                    const value = event.target.value;
                    setProductName(value);
                    if (!value) {
                      setManualCanonicalId(null);
                      setUnit('g');
                      return;
                    }
                    if (!manualCanonicalId) {
                      const nextSuggested = suggestCanonicalIngredientId(value, combinedIngredients);
                      if (nextSuggested) {
                        const meta = getIngredientMeta(nextSuggested);
                        if (meta?.defaultUnit) {
                          setUnit(meta.defaultUnit);
                        }
                      }
                    }
                  }}
                  placeholder="Brand X Greek Yogurt 0%"
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-transparent px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                />
              </label>
              <div className="space-y-2">
                <label className="text-xs uppercase tracking-wide text-slate-400">
                  Maps to ingredient
                </label>
                <input
                  value={mappingQuery}
                  onChange={(event) => {
                    setMappingQuery(event.target.value);
                  }}
                  placeholder="Search ingredient catalog"
                  className="w-full rounded-lg border border-slate-700 bg-transparent px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                />
                {renderMappingList(mappingOptions, (ingredient) => {
                  setManualCanonicalId(ingredient.id);
                  setMappingQuery(ingredient.name);
                  setUnit(ingredient.defaultUnit);
                })}
                <p className="text-xs text-slate-500">
                  Current mapping: {getIngredientName(canonicalIngredientId)}
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <label className="text-xs uppercase tracking-wide text-slate-400">
                  Quantity
                  <input
                    type="number"
                    min={0}
                    inputMode="decimal"
                    value={quantityInput}
                    onChange={(event) => setQuantityInput(event.target.value)}
                    className="mt-1 w-32 rounded-lg border border-slate-700 bg-transparent px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
                  />
                </label>
                <label className="text-xs uppercase tracking-wide text-slate-400">
                  Unit
                  <select
                    value={unit}
                    onChange={(event) => setUnit(event.target.value as 'g' | 'ml' | 'pcs')}
                    className="mt-1 rounded-lg border border-slate-700 bg-transparent px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
                  >
                    {units.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="flex flex-wrap justify-end gap-3">
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-full border border-slate-600 px-4 py-2 text-sm text-slate-300 hover:border-slate-400"
                >
                  Reset
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  className="rounded-full bg-gradient-to-r from-amber-500 to-rose-500 px-5 py-2 text-sm font-semibold text-slate-950 transition hover:brightness-110"
                >
                  Save to pantry
                </button>
              </div>
            </div>
          ) : (
            <p className="mt-4 text-sm text-slate-400">
              Press &ldquo;+ Add product&rdquo; to open the capture sheet. Your last entry stays saved if you close it.
            </p>
          )}
          <div className="mt-6 rounded-2xl border border-slate-800 bg-black/20 p-4">
            <p className="text-sm font-semibold text-slate-200">Quick add staples</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {QUICK_ADD_ITEMS.map((item) => (
                <button
                  key={item.canonicalIngredientId}
                  type="button"
                  onClick={() =>
                    handleQuickAdd(item.canonicalIngredientId, item.quantity, item.unit)
                  }
                  className="rounded-full border border-slate-700 px-4 py-1 text-sm text-slate-200 transition hover:border-amber-400 hover:text-white"
                >
                  {getIngredientName(item.canonicalIngredientId)}
                </button>
              ))}
            </div>
          </div>
        </div>

        {showIngredientCreatorPanel && (
          <div className="rounded-2xl border border-slate-800 bg-black/40 p-6 shadow-lg shadow-black/30">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-wide text-slate-400">Canonical catalog</p>
                <h3 className="text-xl font-semibold text-white">Create ingredient</h3>
                <p className="text-sm text-slate-400">
                  Build a reusable ingredient with macros so future products can map cleanly.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowIngredientCreatorPanel(false)}
                className="rounded-full border border-slate-600 px-4 py-2 text-sm font-semibold text-white hover:border-rose-400 hover:text-rose-200"
              >
                − Close
              </button>
            </div>
            <div className="mt-4 space-y-4 text-sm text-slate-300">
              <label className="text-xs uppercase tracking-wide text-slate-400">
                Name
                <input
                  value={newIngredientName}
                  onChange={(event) => setNewIngredientName(event.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-700 bg-transparent px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
                  placeholder="Ex: Brand X Vanilla Yogurt"
                />
              </label>
              <div className="grid gap-3 md:grid-cols-3">
                <label className="text-xs uppercase tracking-wide text-slate-400">
                  Category
                  <select
                    value={newIngredientCategory}
                    onChange={(event) =>
                      setNewIngredientCategory(event.target.value as Ingredient['category'])
                    }
                    className="mt-1 w-full rounded-lg border border-slate-700 bg-transparent px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
                  >
                    <option value="protein">protein</option>
                    <option value="carb">carb</option>
                    <option value="produce">produce</option>
                    <option value="dairy">dairy</option>
                    <option value="condiment">condiment</option>
                    <option value="fat">fat</option>
                    <option value="fruit">fruit</option>
                    <option value="legume">legume</option>
                    <option value="other">other</option>
                  </select>
                </label>
                <label className="text-xs uppercase tracking-wide text-slate-400">
                  Default unit
                  <select
                    value={newIngredientUnit}
                    onChange={(event) => setNewIngredientUnit(event.target.value as 'g' | 'ml' | 'pcs')}
                    className="mt-1 w-full rounded-lg border border-slate-700 bg-transparent px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
                  >
                    {units.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="text-xs uppercase tracking-wide text-slate-400">
                  Calories /100g
                  <input
                    type="number"
                    min={0}
                    value={newIngredientMacros.calories}
                    onChange={(event) =>
                      setNewIngredientMacros((prev) => ({
                        ...prev,
                        calories: Number(event.target.value),
                      }))
                    }
                    className="mt-1 w-full rounded-lg border border-slate-700 bg-transparent px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
                  />
                </label>
              </div>
              <div className="grid gap-3 md:grid-cols-3">
                <label className="text-xs uppercase tracking-wide text-slate-400">
                  Protein /100g
                  <input
                    type="number"
                    min={0}
                    value={newIngredientMacros.protein}
                    onChange={(event) =>
                      setNewIngredientMacros((prev) => ({
                        ...prev,
                        protein: Number(event.target.value),
                      }))
                    }
                    className="mt-1 w-full rounded-lg border border-slate-700 bg-transparent px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
                  />
                </label>
                <label className="text-xs uppercase tracking-wide text-slate-400">
                  Carbs /100g
                  <input
                    type="number"
                    min={0}
                    value={newIngredientMacros.carbs}
                    onChange={(event) =>
                      setNewIngredientMacros((prev) => ({
                        ...prev,
                        carbs: Number(event.target.value),
                      }))
                    }
                    className="mt-1 w-full rounded-lg border border-slate-700 bg-transparent px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
                  />
                </label>
                <label className="text-xs uppercase tracking-wide text-slate-400">
                  Fat /100g
                  <input
                    type="number"
                    min={0}
                    value={newIngredientMacros.fat}
                    onChange={(event) =>
                      setNewIngredientMacros((prev) => ({
                        ...prev,
                        fat: Number(event.target.value),
                      }))
                    }
                    className="mt-1 w-full rounded-lg border border-slate-700 bg-transparent px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
                  />
                </label>
              </div>
              <button
                type="button"
                onClick={handleCreateIngredient}
                className="w-full rounded-full border border-emerald-400/60 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-emerald-200 transition hover:border-emerald-300"
              >
                Save ingredient
              </button>
            </div>
          </div>
        )}

        <div className="rounded-3xl border border-slate-900/60 bg-[var(--surface)]/70 shadow-2xl shadow-black/50">
          <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
            <div>
              <p className="text-sm uppercase tracking-wide text-slate-400">Pantry database</p>
              <p className="text-2xl font-semibold text-white">{pantry.length} items tracked</p>
            </div>
            <span className="rounded-full border border-slate-800 px-4 py-1 text-xs text-slate-300">
              Auto-saved locally
            </span>
          </div>
          <div className="flex flex-col lg:flex-row">
            <aside className="border-b border-slate-800 bg-black/15 px-6 py-5 lg:w-72 lg:border-b-0 lg:border-r">
              <p className="text-xs uppercase tracking-[0.3em] text-slate-500">Filters</p>
              <div className="mt-4 space-y-4 text-sm">
                <label className="text-xs uppercase tracking-wide text-slate-400">
                  Search products
                  <input
                    value={tableSearch}
                    onChange={(event) => setTableSearch(event.target.value)}
                    placeholder="Search pantry"
                    className="mt-1 w-full rounded-lg border border-slate-700 bg-transparent px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
                  />
                </label>
                <label className="text-xs uppercase tracking-wide text-slate-400">
                  Category
                  <select
                    value={categoryFilter}
                    onChange={(event) => setCategoryFilter(event.target.value as typeof categoryFilter)}
                    className="mt-1 w-full rounded-lg border border-slate-700 bg-transparent px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
                  >
                    <option value="all">All</option>
                    {catalogCategories.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="text-xs uppercase tracking-wide text-slate-400">
                  Sort by
                  <select
                    value={sortField}
                    onChange={(event) => setSortField(event.target.value as typeof sortField)}
                    className="mt-1 w-full rounded-lg border border-slate-700 bg-transparent px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
                  >
                    <option value="name">Name</option>
                    <option value="quantity">Quantity</option>
                    <option value="updated">Updated</option>
                  </select>
                </label>
                <label className="text-xs uppercase tracking-wide text-slate-400">
                  Direction
                  <select
                    value={sortDirection}
                    onChange={(event) => setSortDirection(event.target.value as typeof sortDirection)}
                    className="mt-1 w-full rounded-lg border border-slate-700 bg-transparent px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
                  >
                    <option value="asc">Asc</option>
                    <option value="desc">Desc</option>
                  </select>
                </label>
              </div>
            </aside>
            <div className="flex-1 overflow-x-auto">
              <div className="min-w-[720px]">
                <div className="grid grid-cols-[2.4fr_1fr_1fr_1fr_auto] border-b border-slate-800 bg-[var(--surface-muted)]/60 px-6 py-3 text-xs font-semibold uppercase tracking-[0.2em] text-slate-400">
                  <span>Product</span>
                  <span className="text-center">Quantity</span>
                  <span className="text-center">Unit</span>
                  <span className="text-center">Updated</span>
                  <span className="text-center">Actions</span>
                </div>
                {sortedPantry.length === 0 ? (
                  <div className="px-6 py-8 text-sm text-slate-400">
                    No pantry items yet. Use &ldquo;+ Add product&rdquo; to capture your first staples.
                  </div>
                ) : (
                  sortedPantry.map((item) => {
                    const isUnmapped =
                      !item.meta || item.canonicalIngredientId === UNKNOWN_INGREDIENT_ID;
                    return (
                      <div
                        key={item.id}
                        id={`pantry-row-${item.id}`}
                        className="grid grid-cols-[2.4fr_1fr_1fr_1fr_auto] items-center border-b border-slate-900/40 px-6 py-4 text-sm text-slate-100 transition hover:bg-white/5"
                      >
                        <div className="flex items-start gap-3">
                          <span className="mt-1 rounded-full bg-white/5 px-3 py-2 text-base">
                            {categoryIcons[item.meta?.category ?? 'other']}
                          </span>
                          <div className="flex flex-col gap-1">
                            <span className="text-base font-semibold text-white">
                              {item.displayName}
                            </span>
                            <span className="text-xs text-slate-400">
                              maps to: {getIngredientName(item.canonicalIngredientId)}
                            </span>
                            {isUnmapped && (
                              <span className="text-xs font-semibold uppercase tracking-wide text-amber-300">
                                Needs mapping
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center justify-center">
                          <input
                            type="number"
                            min={0}
                            value={item.quantity}
                            onChange={(event) =>
                              updatePantryItem(item.id, {
                                quantity: Number(event.target.value),
                              })
                            }
                            className="w-24 rounded-lg border border-slate-700 bg-transparent px-3 py-1 text-sm text-white focus:border-amber-400 focus:outline-none"
                          />
                        </div>
                        <div className="flex items-center justify-center">
                          <select
                            value={item.unit}
                            onChange={(event) =>
                              updatePantryItem(item.id, {
                                unit: event.target.value as PantryItem['unit'],
                              })
                            }
                            className="rounded-lg border border-slate-700 bg-transparent px-3 py-1 text-sm text-white focus:border-amber-400 focus:outline-none"
                          >
                            {units.map((option) => (
                              <option key={option} value={option}>
                                {option}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="text-center text-xs text-slate-400">
                          {new Intl.DateTimeFormat('en', {
                            month: 'short',
                            day: 'numeric',
                          }).format(new Date(item.updatedAt))}
                        </div>
                        <div className="flex flex-col items-center gap-2 text-xs">
                          <button
                            type="button"
                            onClick={() => {
                              setRemappingId(item.id);
                              setRemapQuery('');
                            }}
                            className="rounded-full border border-slate-700 px-3 py-1 text-[11px] uppercase tracking-wide text-slate-200 hover:border-amber-400"
                          >
                            Re-map
                          </button>
                          <button
                            type="button"
                            onClick={() => removePantryItem(item.id)}
                            className="text-[11px] uppercase tracking-wide text-rose-300"
                          >
                            Remove
                          </button>
                        </div>
                        {remappingId === item.id && (
                          <div className="col-span-5 mt-3 rounded-2xl border border-slate-800 bg-black/30 px-4 py-3 text-sm">
                            <p className="text-xs uppercase tracking-wide text-slate-400">
                              Select new canonical ingredient
                            </p>
                            <input
                              value={remapQuery}
                              onChange={(event) => setRemapQuery(event.target.value)}
                              className="mt-2 w-full rounded-lg border border-slate-700 bg-transparent px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
                              placeholder="Search catalog"
                            />
                            <div className="mt-2">
                              {renderMappingList(remapOptions, (ingredient) => {
                                remapPantryItem(item.id, ingredient.id);
                                setRemappingId(null);
                                setRemapQuery('');
                              })}
                            </div>
                            <button
                              type="button"
                              onClick={() => setRemappingId(null)}
                              className="mt-2 text-xs text-slate-400"
                            >
                              Cancel
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
      </div>
      {toastMessage && (
        <div
          className={`pointer-events-none fixed bottom-6 right-6 z-50 max-w-sm rounded-2xl border border-slate-700/60 bg-black/80 px-5 py-4 text-sm text-white shadow-2xl shadow-black/50 transition-all duration-300 ${
            toastVisible ? 'translate-y-0 opacity-100' : 'translate-y-4 opacity-0'
          }`}
        >
          <p className="font-semibold text-white">{toastMessage}</p>
          <p className="text-xs text-slate-400">Synced to your PrepWise pantry</p>
        </div>
      )}
    </>
  );
};
