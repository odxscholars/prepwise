'use client';

import { Dashboard } from '@/components/dashboard/dashboard';
import { curatedRecipes } from '@/data';

export default function Home() {
  return <Dashboard curatedRecipes={curatedRecipes} />;
}
