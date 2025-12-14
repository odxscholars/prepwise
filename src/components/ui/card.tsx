import { ReactNode } from 'react';
import { cn } from '@/lib/utils';

type CardProps = {
  title?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
};

export const Card = ({ title, actions, children, className }: CardProps) => {
  return (
    <div
      className={cn(
        'rounded-2xl border border-slate-800 bg-[var(--surface-muted)]/80 p-5 shadow-lg shadow-black/40 backdrop-blur',
        className
      )}
    >
      {(title || actions) && (
        <div className="mb-3 flex items-center justify-between gap-3">
          {title && <h3 className="text-base font-semibold text-white">{title}</h3>}
          {actions}
        </div>
      )}
      <div className="text-sm text-slate-300">{children}</div>
    </div>
  );
};
