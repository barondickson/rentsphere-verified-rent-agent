import type { ButtonHTMLAttributes, ReactNode } from 'react';

type Variant = 'primary' | 'secondary' | 'success' | 'accent' | 'danger' | 'ghost';

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  children: ReactNode;
  fullWidth?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

const styles: Record<Variant, string> = {
  primary: 'bg-primary text-white hover:bg-primary-light shadow-sm',
  secondary: 'border-2 border-primary text-ink bg-card hover:bg-surface',
  success: 'bg-success text-white hover:opacity-90 shadow-sm',
  accent: 'bg-accent text-white hover:opacity-90 shadow-sm',
  danger: 'bg-danger text-white hover:opacity-90 shadow-sm',
  ghost: 'bg-transparent text-ink hover:bg-surface',
};

const sizes = {
  sm: 'px-3 py-1.5 text-sm',
  md: 'px-4 py-2.5 text-sm',
  lg: 'px-5 py-3.5 text-base',
};

export function Button({
  variant = 'primary',
  children,
  fullWidth,
  size = 'md',
  className = '',
  disabled,
  ...rest
}: Props) {
  return (
    <button
      className={`inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-all active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none ${styles[variant]} ${sizes[size]} ${fullWidth ? 'w-full' : ''} ${className}`}
      disabled={disabled}
      {...rest}
    >
      {children}
    </button>
  );
}
