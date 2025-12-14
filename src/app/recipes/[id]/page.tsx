import { notFound } from 'next/navigation';
import { RecipeDetail } from '@/components/recipes/recipe-detail';
import { curatedRecipes } from '@/data';

type RecipeDetailPageProps = {
  params: { id?: string } | Promise<{ id?: string }>;
};

export default async function RecipeDetailPage({ params }: RecipeDetailPageProps) {
  const resolved = await params;
  if (!resolved?.id) {
    notFound();
  }

  return (
    <RecipeDetail
      recipeId={resolved.id}
      curatedRecipes={curatedRecipes}
    />
  );
}
