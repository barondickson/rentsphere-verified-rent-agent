import { LogOut } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../lib/auth';

/** Shared marketplace logout — clears one session for all roles. */
export function LogoutButton({
  compact,
  variant = 'default',
}: {
  compact?: boolean;
  variant?: 'default' | 'onBrand' | 'sidebar';
}) {
  const { session, logout } = useAuth();
  const navigate = useNavigate();

  if (!session) return null;

  const onLogout = () => {
    logout();
    navigate('/');
  };

  const base =
    variant === 'onBrand'
      ? 'border border-white/25 bg-white/10 text-white hover:bg-white/20'
      : variant === 'sidebar'
        ? 'w-full justify-start border border-ink/10 bg-surface text-ink hover:bg-danger/10 hover:text-danger'
        : 'border border-ink/15 bg-card text-ink hover:bg-danger/10 hover:text-danger';

  return (
    <button
      type="button"
      onClick={onLogout}
      className={`inline-flex items-center gap-1.5 rounded-xl font-semibold transition active:scale-[0.98] ${base} ${
        compact ? 'px-2.5 py-1.5 text-xs' : 'px-3 py-2 text-sm'
      }`}
      aria-label="Log out"
    >
      <LogOut className={compact ? 'h-3.5 w-3.5' : 'h-4 w-4'} />
      {compact ? 'Logout' : 'Log out'}
    </button>
  );
}
