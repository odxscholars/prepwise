'use client';

import { cn } from '@/lib/utils';

type SliderProps = {
  min: number;
  max: number;
  value: number;
  onChange: (value: number) => void;
  label?: string;
};

export const Slider = ({ min, max, value, onChange, label }: SliderProps) => (
  <label className="flex w-full flex-col gap-2 text-sm text-slate-300">
    {label && <span className="font-medium text-white">{label}</span>}
    <div className="flex items-center gap-3">
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="h-2 w-full cursor-pointer appearance-none rounded-full bg-slate-800 accent-amber-400"
      />
      <span className={cn('w-10 text-right font-semibold text-amber-300')}>{value}</span>
    </div>
  </label>
);
