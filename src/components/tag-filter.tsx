'use client';

import { cn } from '@/lib/utils';

type TagFilterProps = {
  tags: string[];
  selected: string[];
  onToggle: (tag: string) => void;
};

export const TagFilter = ({ tags, selected, onToggle }: TagFilterProps) => (
  <div className="flex flex-wrap gap-2">
    {tags.map((tag) => {
      const active = selected.includes(tag);
      return (
        <button
          key={tag}
          type="button"
          onClick={() => onToggle(tag)}
          className={cn(
            'rounded-full border px-3 py-1 text-xs font-semibold uppercase tracking-wide transition-colors',
            active
              ? 'border-transparent bg-gradient-to-r from-amber-500 to-rose-500 text-slate-950'
              : 'border-slate-700 text-slate-300 hover:text-white'
          )}
        >
          {tag}
        </button>
      );
    })}
  </div>
);
