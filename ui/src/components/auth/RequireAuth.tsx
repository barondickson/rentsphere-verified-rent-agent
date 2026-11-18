import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../lib/auth';
import type { OnboardingRole } from '../../lib/roles';

/**
 * Soft gate for marketplace role shells (Market, Landlord, Hotel, Agent, Artisan).
 * One shared session — any logged-in marketplace user may enter any shell.
 * Logged-out users are sent to the single Login page.
 */
export function RequireAuth({
  hintRole,
  children,
}: {
  hintRole?: OnboardingRole;
  children: React.ReactNode;
}) {
  const { session, ready } = useAuth();
  const location = useLocation();

  if (!ready) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center text-sm text-ink/50">
        Loading session…
      </div>
    );
  }

  if (!session) {
    const params = new URLSearchParams();
    params.set('from', location.pathname + location.search);
    if (hintRole) params.set('role', hintRole === 'tenant' ? 'market' : hintRole);
    return <Navigate to={`/login?${params.toString()}`} replace />;
  }

  return <>{children}</>;
}
