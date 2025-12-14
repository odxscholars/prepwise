import { PantryView } from '@/components/pantry/pantry-view';
import { ingredientCatalog } from '@/data';

export default function PantryPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-white">Pantry</h1>
        <p className="text-sm text-slate-300">
          Search the ingredient catalog, add or update quantities, and keep PrepWise in sync with your shelves.
        </p>
      </div>
      <PantryView ingredients={ingredientCatalog} />
    </div>
  );
}
