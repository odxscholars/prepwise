'use client';

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { Ingredient, PantryItem, Recipe } from '@/types';
import {
  normalizePantryItem,
  resolveIngredientNameWithCustom,
} from '@/store/pantry-utils';

export type RecipeFilters = {
  minProtein: number;
  maxTime?: number | null;
  tags: string[];
};

type PrepwiseState = {
  pantry: PantryItem[];
  maxMissing: number;
  filters: RecipeFilters;
  userRecipes: Recipe[];
  customIngredients: Ingredient[];
};

type PrepwiseActions = {
  setMaxMissing: (value: number) => void;
  createPantryItem: (
    input: Omit<PantryItem, 'id' | 'updatedAt'> & { id?: string }
  ) => void;
  updatePantryItem: (id: string, updates: Partial<Omit<PantryItem, 'id'>>) => void;
  removePantryItem: (id: string) => void;
  remapPantryItem: (id: string, canonicalIngredientId: string) => void;
  setFilters: (filters: Partial<RecipeFilters>) => void;
  resetFilters: () => void;
  quickAdd: (
    canonicalIngredientId: string,
    displayName: string | null,
    quantity: number,
    unit: PantryItem['unit']
  ) => void;
  addUserRecipe: (recipe: Recipe) => void;
  removeUserRecipe: (recipeId: string) => void;
  addCustomIngredient: (ingredient: Ingredient) => void;
};

const DEFAULT_FILTERS: RecipeFilters = {
  minProtein: 0,
  maxTime: null,
  tags: [],
};

const initialState: PrepwiseState = {
  pantry: [],
  maxMissing: 3,
  filters: DEFAULT_FILTERS,
  userRecipes: [],
  customIngredients: [],
};

const storage =
  typeof window !== 'undefined'
    ? createJSONStorage<PrepwiseState>(() => localStorage)
    : undefined;

const SCHEMA_VERSION = 2;

export const usePrepwiseStore = create<PrepwiseState & PrepwiseActions>()(
  persist(
    (set, get) => ({
      ...initialState,
      setMaxMissing: (value) => set({ maxMissing: value }),
      createPantryItem: (input) =>
        set((state) => {
          const sanitized = normalizePantryItem(input, state.customIngredients);
          return {
            pantry: [sanitized, ...state.pantry],
          };
        }),
      updatePantryItem: (id, updates) =>
        set((state) => ({
          pantry: state.pantry.map((item) =>
            item.id === id
              ? {
                  ...item,
                  ...updates,
                  updatedAt: new Date().toISOString(),
                }
              : item
          ),
        })),
      remapPantryItem: (id, canonicalIngredientId) =>
        get().updatePantryItem(id, {
          canonicalIngredientId,
        }),
      removePantryItem: (id) =>
        set((state) => ({
          pantry: state.pantry.filter((item) => item.id !== id),
        })),
      setFilters: (filters) =>
        set((state) => ({
          filters: { ...state.filters, ...filters },
        })),
      resetFilters: () => set({ filters: DEFAULT_FILTERS }),
      quickAdd: (canonicalIngredientId, displayName, quantity, unit) => {
        const state = get();
        const name =
          displayName ??
          resolveIngredientNameWithCustom(
            canonicalIngredientId,
            state.customIngredients
          );
        state.createPantryItem({
          displayName: name,
          canonicalIngredientId,
          quantity,
          unit,
        });
      },
      addUserRecipe: (recipe) =>
        set((state) => ({
          userRecipes: [recipe, ...state.userRecipes],
        })),
      removeUserRecipe: (recipeId) =>
        set((state) => ({
          userRecipes: state.userRecipes.filter((recipe) => recipe.id !== recipeId),
        })),
      addCustomIngredient: (ingredient) =>
        set((state) => {
          const existingIndex = state.customIngredients.findIndex(
            (entry) => entry.id === ingredient.id
          );
          if (existingIndex >= 0) {
            const customIngredients = [...state.customIngredients];
            customIngredients[existingIndex] = ingredient;
            return { customIngredients };
          }
          return { customIngredients: [ingredient, ...state.customIngredients] };
        }),
    }),
    {
      name: 'prepwise-store',
      storage,
      version: SCHEMA_VERSION,
      migrate: async (
        persistedState: Partial<PrepwiseState> | undefined,
        version
      ) => {
        if (!persistedState) return initialState;
        const migrated: PrepwiseState = {
          ...initialState,
          ...persistedState,
        } as PrepwiseState;
        migrated.customIngredients = persistedState.customIngredients ?? [];
        if (version < 2) {
          migrated.pantry = (persistedState.pantry ?? []).map((item) =>
            normalizePantryItem(item as Partial<PantryItem>)
          );
        } else if (persistedState.pantry) {
          migrated.pantry = persistedState.pantry.map((item) =>
            normalizePantryItem(item as Partial<PantryItem>)
          );
        }
        return migrated;
      },
      partialize: (state) => ({
        pantry: state.pantry,
        maxMissing: state.maxMissing,
        userRecipes: state.userRecipes,
        customIngredients: state.customIngredients,
      }),
    }
  )
);
