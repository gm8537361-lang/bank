import React from 'react';

interface StatCardProps {
  label: string;
  value: string | number;
  detail?: string;
  icon?: React.ReactNode;
  accent?: 'default' | 'primary' | 'gold' | 'emerald' | 'crimson';
  onClick?: () => void;
}

export function StatCard({
  label,
  value,
  detail,
  icon,
  accent = 'default',
  onClick,
}: StatCardProps) {
  const iconTone = {
    default: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
    primary: 'bg-[var(--idrisi-primary)]/10 text-[var(--idrisi-primary)] dark:bg-blue-950/60 dark:text-blue-300',
    gold: 'bg-[var(--idrisi-accent-soft)] text-[var(--idrisi-accent)]',
    emerald: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400',
    crimson: 'bg-red-50 text-red-700 dark:bg-red-950/50 dark:text-red-400',
  }[accent];

  const Tag = onClick ? 'button' : 'div';

  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`text-left w-full rounded-xl bg-white dark:bg-[#111B2E] border border-slate-200 dark:border-slate-800 p-4 transition-colors ${
        onClick
          ? 'cursor-pointer hover:border-[var(--idrisi-accent)]/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--idrisi-accent)]'
          : ''
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400 leading-snug">
          {label}
        </span>
        {icon && <div className={`p-1.5 rounded-lg shrink-0 ${iconTone}`}>{icon}</div>}
      </div>
      <div className="mt-2.5 text-xl font-semibold tracking-tight text-slate-900 dark:text-slate-50 font-mono-num truncate">
        {value}
      </div>
      {detail && (
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 truncate">{detail}</p>
      )}
    </Tag>
  );
}
