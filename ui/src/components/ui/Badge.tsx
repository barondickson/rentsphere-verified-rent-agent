import { CheckCircle2, Sparkles, Star } from 'lucide-react';

type Kind = 'verified' | 'featured' | 'new' | 'status';

interface Props {
  kind: Kind;
  label?: string;
  pulse?: boolean;
}

export function Badge({ kind, label, pulse }: Props) {
  if (kind === 'verified') {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-full bg-success-light px-2 py-0.5 text-xs font-semibold text-success ${pulse ? 'pulse-verified' : ''}`}
      >
        <CheckCircle2 className="h-3 w-3" />
        {label ?? 'Verified'}
      </span>
    );
  }
  if (kind === 'featured') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-accent-light px-2 py-0.5 text-xs font-semibold text-accent">
        <Star className="h-3 w-3 fill-accent" />
        {label ?? 'Featured'}
      </span>
    );
  }
  if (kind === 'new') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-600 dark:bg-blue-950 dark:text-blue-300">
        <Sparkles className="h-3 w-3" />
        {label ?? 'New'}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-full bg-surface px-2 py-0.5 text-xs font-semibold text-ink">
      {label}
    </span>
  );
}
