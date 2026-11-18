import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../lib/theme';

type Props = {
  /** On brand/dark headers use light chrome */
  variant?: 'default' | 'onBrand';
  className?: string;
  compact?: boolean;
};

export function ThemeToggle({ variant = 'default', className = '', compact }: Props) {
  const { isDark, toggleTheme } = useTheme();

  const base =
    variant === 'onBrand'
      ? 'bg-white/10 text-white hover:bg-white/20'
      : 'bg-card text-ink ring-1 ring-ink/10 hover:bg-surface';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Day mode' : 'Night mode'}
      className={`inline-flex items-center justify-center gap-1.5 rounded-full transition ${base} ${
        compact ? 'h-9 w-9' : 'h-9 px-3 text-xs font-semibold'
      } ${className}`}
    >
      {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
      {!compact && <span>{isDark ? 'Day' : 'Night'}</span>}
    </button>
  );
}
