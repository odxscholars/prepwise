'use client';

import { cn } from '@/lib/utils';

export type TabOption = {
  value: string;
  label: string;
};

type TabsProps = {
  value: string;
  options: TabOption[];
  onChange: (value: string) => void;
};

export const Tabs = ({ value, options, onChange }: TabsProps) => {
  return (
    <div className="inline-flex rounded-full border border-slate-800 bg-[var(--surface-muted)] p-1 shadow-sm shadow-black/30">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => onChange(option.value)}
          className={cn(
            'rounded-full px-4 py-1.5 text-sm font-medium transition-all',
            value === option.value
              ? 'bg-gradient-to-r from-amber-500 to-rose-500 text-slate-950 shadow'
              : 'text-slate-300 hover:text-white'
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
};
