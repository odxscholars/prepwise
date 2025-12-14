# PrepWise

PrepWise is a pantry-aware meal prep assistant built with the Next.js App Router, TypeScript, Tailwind CSS, and a lightweight component kit. It combines curated seed recipes with your own saved ideas to surface meals you can cook now, near-miss unlocks, and the most impactful ingredients to buy next—all wrapped in a premium dark theme inspired by modern culinary dashboards.

## Tech stack
- Next.js 16 (App Router) + React 19
- TypeScript with strict mode
- Tailwind CSS 4
- Zustand for local state + localStorage persistence

## Getting started
```bash
npm install
npm run dev
```
Visit `http://localhost:3000` to use the dashboard. Lint the project with `npm run lint`.

## How to use
- **Dashboard (`/`)** shows pantry count, cook-now and unlockable recipes, and the “Best ingredients to buy” list. Adjust the missing-ingredient slider to change unlock tolerance. Recipe cards list tags, time, macros, and link to detail pages.
- **Pantry (`/pantry`)** captures real product names while mapping each item to a canonical ingredient. Auto-suggestions guess the mapping, you can create new canonical ingredients if nothing matches, and the database-style table highlights unresolved items with remap controls. Quantity/unit edits remain inline and everything persists locally.
- **Recipes (`/recipes`)** offers tabs for Cook Now, Unlockable, and All recipes, plus min protein, max time, tag filters, and sorting. A recipe builder card lets you craft and save your own dishes (including hero images) alongside the curated catalog.
- **Recipe detail (`/recipes/[id]`)** displays ingredient checklists with missing highlights, steps, macros per serving + total batch, and a servings scaler (2–12 servings) that updates ingredient amounts + batch macros.
- **Seed data** lives in `src/data/ingredients.json` (25+ common pantry items with macros) and `src/data/recipes.json` (curated meal-prep recipes you can extend).

## Next steps
1. **Authentication + database**: Add Supabase or a hosted Postgres database to persist pantry + preferences per user. Migrate the Zustand store to read/write via API routes while keeping local caching for optimistic updates.
2. **AI integration**: Introduce a server action that calls an LLM or recipe-generation API (e.g., OpenAI Responses). Send pantry contents + macro targets, persist the best ideas, and merge them alongside curated/user recipes using the existing matching pipeline.
