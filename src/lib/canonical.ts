import { Ingredient } from '@/types';
import { ingredientCatalog, ingredientMap } from '@/data';

export const UNKNOWN_INGREDIENT_ID = 'unknown';

const normalize = (value: string) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

const scoreStringSimilarity = (term: string, candidate: string) => {
  const normalizedTerm = normalize(term);
  const normalizedCandidate = normalize(candidate);
  if (!normalizedTerm || !normalizedCandidate) return 0;
  if (normalizedTerm === normalizedCandidate) return 100;
  if (normalizedCandidate.startsWith(normalizedTerm)) return 80;
  if (normalizedTerm.startsWith(normalizedCandidate)) return 75;
  if (normalizedCandidate.includes(normalizedTerm)) return 65;
  const termTokens = new Set(normalizedTerm.split(' '));
  const candidateTokens = normalizedCandidate.split(' ');
  const matches = candidateTokens.filter((token) => termTokens.has(token));
  if (matches.length === 0) return 0;
  const precision = matches.length / candidateTokens.length;
  const recall = matches.length / termTokens.size;
  return Math.round((precision + recall) * 40);
};

const scoreIngredient = (term: string, ingredient: Ingredient) => {
  const candidates = [ingredient.name, ingredient.id, ...ingredient.aliases];
  return Math.max(...candidates.map((candidate) => scoreStringSimilarity(term, candidate)));
};

export const suggestCanonicalIngredientId = (
  productName: string,
  catalog: Ingredient[] = ingredientCatalog,
  fallback: string = UNKNOWN_INGREDIENT_ID
) => {
  if (!productName) return fallback;
  let bestScore = 0;
  let bestId = fallback;
  for (const ingredient of catalog) {
    const score = scoreIngredient(productName, ingredient);
    if (score > bestScore) {
      bestScore = score;
      bestId = ingredient.id;
    }
    if (bestScore >= 90) break;
  }
  return bestId;
};

export const resolveIngredientName = (ingredientId: string) =>
  ingredientMap[ingredientId]?.name ?? 'Unknown ingredient';
