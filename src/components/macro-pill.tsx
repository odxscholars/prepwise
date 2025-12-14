import { MacroBreakdown } from '@/types';

export const MacroPill = ({ macros }: { macros: MacroBreakdown }) => {
  return (
    <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-slate-300">
      <span className="rounded-full bg-slate-800/80 px-3 py-1 text-amber-300">
        {Math.round(macros.calories)} cal
      </span>
      <span className="rounded-full bg-emerald-900/40 px-3 py-1 text-emerald-300">
        P {Math.round(macros.protein)} g
      </span>
      <span className="rounded-full bg-sky-900/40 px-3 py-1 text-sky-300">
        C {Math.round(macros.carbs)} g
      </span>
      <span className="rounded-full bg-rose-900/40 px-3 py-1 text-rose-300">
        F {Math.round(macros.fat)} g
      </span>
    </div>
  );
};
