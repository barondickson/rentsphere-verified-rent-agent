import { useNavigate } from 'react-router-dom';
import { Building2, HardHat, Hotel, KeyRound, LogIn, User } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { PrototypeModes } from '../../components/PrototypeModes';
import { useAuth } from '../../lib/auth';
import type { OnboardingRole } from '../../lib/roles';
import { LogoutButton } from '../../components/auth/LogoutButton';

const roles: {
  id: OnboardingRole;
  label: string;
  desc: string;
  icon: typeof User;
}[] = [
  { id: 'tenant', label: 'Market', desc: 'Find homes & hotels', icon: User },
  { id: 'landlord', label: 'Landlord', desc: 'List & manage', icon: KeyRound },
  { id: 'agent', label: 'Agent', desc: 'Broker properties', icon: Building2 },
  { id: 'hotel', label: 'Hotel', desc: 'Stays · HID optional', icon: Hotel },
  { id: 'artisan', label: 'Artisan', desc: 'Offer services', icon: HardHat },
];

export function Welcome() {
  const navigate = useNavigate();
  const { session, destinationFor } = useAuth();

  const startOnboarding = (role: OnboardingRole) => {
    navigate(`/onboarding/verify?role=${role}`);
  };

  return (
    <div className="flex min-h-[100dvh] flex-col animate-fade-in md:min-h-0 md:flex-1">
      <div className="relative flex flex-col bg-gradient-to-b from-primary via-primary to-primary-light px-6 pb-10 pt-10 text-white md:px-10 md:pb-14 md:pt-14 lg:px-12">
        <div className="absolute inset-0 overflow-hidden opacity-20">
          <div className="absolute -right-10 top-20 h-40 w-40 rounded-full bg-success blur-3xl" />
          <div className="absolute -left-10 bottom-20 h-40 w-40 rounded-full bg-accent blur-3xl" />
        </div>
        <div className="relative z-10 mx-auto w-full max-w-3xl">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium backdrop-blur">
            <span className="h-2 w-2 rounded-full bg-success pulse-verified" />
            Nigeria’s digital housing infrastructure
          </div>
          <div className="mb-2 flex h-14 w-14 items-center justify-center rounded-2xl bg-success text-2xl font-bold shadow-lg">
            RS
          </div>
          <h1 className="mt-4 text-3xl font-extrabold leading-tight tracking-tight md:text-4xl lg:text-5xl">
            Trusted Housing<br />Starts Here
          </h1>
          <p className="mt-3 max-w-xl text-sm text-white/70 md:text-base">
            Long-term rentals, short stays, hotels & artisan services. HID is yours — share when a rental needs trust.
          </p>
          {session && (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <p className="text-xs text-white/70">
                Signed in as <span className="font-semibold text-white">{session.name}</span>
              </p>
              <Button
                size="sm"
                variant="accent"
                onClick={() => navigate(destinationFor())}
              >
                Open app
              </Button>
              <LogoutButton compact variant="onBrand" />
            </div>
          )}
        </div>
      </div>

      <div className="relative z-20 -mt-6 flex-1 rounded-t-3xl bg-surface px-5 pb-8 pt-6 md:-mt-8 md:rounded-t-[2rem] md:px-10 md:pb-10 lg:px-12">
        <div className="mx-auto w-full max-w-3xl">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-ink/40">
            Continue as
          </p>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-5">
            {roles.map(({ id, label, desc, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => startOnboarding(id)}
                className="flex flex-col items-start gap-2 rounded-2xl bg-card p-3.5 text-left shadow-sm ring-1 ring-ink/10 transition hover:-translate-y-0.5 hover:shadow-md hover:ring-accent/40 active:scale-[0.98]"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary/5 text-ink">
                  <Icon className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold">{label}</p>
                  <p className="text-[11px] text-ink/50">{desc}</p>
                </div>
              </button>
            ))}
          </div>
          <div className="mt-5 flex max-w-md flex-col gap-2.5 sm:flex-row">
            <Button fullWidth size="lg" onClick={() => startOnboarding('tenant')}>
              Get started
            </Button>
            <Button
              fullWidth
              size="lg"
              variant="secondary"
              onClick={() => navigate('/login')}
            >
              <LogIn className="h-4 w-4" />
              Log in
            </Button>
          </div>
          <p className="mt-3 max-w-md text-xs text-ink/45">
            New users: Get started → NIN + face. Existing users: Log in (one marketplace account for all roles).
          </p>
          <div className="mt-4 lg:hidden">
            <PrototypeModes compact />
          </div>
        </div>
      </div>
    </div>
  );
}
