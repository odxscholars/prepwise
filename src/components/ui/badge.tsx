import { ReactNode } from 'react';
import { cn } from '@/lib/utils';

type BadgeProps = {
  children: ReactNode;
  variant?: 'default' | 'outline';
  className?: string;
};

export const Badge = ({ children, variant = 'default', className }: BadgeProps) => (
  <span
    className={cn(
      'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium',
      variant === 'default'
        ? 'bg-gradient-to-r from-amber-500 to-rose-500 text-slate-950'
        : 'border border-slate-700 bg-[var(--surface-muted)] text-slate-200',
      className
    )}
  >
    {children}
  </span>
);
