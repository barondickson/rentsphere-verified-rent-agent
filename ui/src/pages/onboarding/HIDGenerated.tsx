import { useNavigate, useSearchParams } from 'react-router-dom';
import { CheckCircle2, Lock, Shield } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { USER } from '../../data/mock';
import { parseRole, ROLE_CONFIG } from '../../lib/roles';
import { useAuth } from '../../lib/auth';

export function HIDGenerated() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { login } = useAuth();
  const role = parseRole(params.get('role'));
  const config = ROLE_CONFIG[role];

  const continueToApp = () => {
    // Completing NIN+face onboarding creates the shared marketplace session
    login({
      name: USER.name,
      email: USER.email,
      phone: USER.phone,
      preferredRole: role,
      onboarded: true,
    });
    navigate(config.destination);
  };

  return (
    <div className="mx-auto flex min-h-[100dvh] w-full max-w-lg flex-col animate-fade-in md:min-h-0 md:py-6">
      <div className="bg-gradient-to-br from-primary to-primary-light px-5 pb-10 pt-10 text-white md:rounded-2xl md:pt-8">
        <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-white/80">
          {config.shortLabel} onboarding
        </div>
        <p className="text-xs font-medium text-white/60">Step 2 of 2</p>
        <h1 className="mt-1 text-2xl font-bold">{config.hidTitle}</h1>
        <p className="mt-1 text-sm text-white/70">
          Person-owned housing identity — share when a rental needs trust
        </p>
      </div>

      <div className="-mt-6 flex-1 px-5">
        <div className="rounded-3xl bg-card p-5 shadow-lg ring-1 ring-ink/10">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-success text-sm font-bold text-white pulse-verified">
                {USER.avatar}
              </div>
              <div>
                <p className="font-semibold">{USER.name}</p>
                <p className="text-xs text-ink/50">{config.cardRole}</p>
              </div>
            </div>
            <Shield className="h-6 w-6 text-success" />
          </div>

          <div className="rounded-2xl bg-primary p-4 text-white">
            <p className="text-[10px] uppercase tracking-widest text-white/50">{config.hidLabel}</p>
            <p className="mt-1 font-mono text-2xl font-bold tracking-wider">{config.hidValue}</p>
            <div className="mt-3 flex items-center gap-1.5 text-xs text-success">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Active · Government-backed
            </div>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-surface p-3">
              <p className="text-[10px] font-semibold uppercase text-ink/40">{config.scoreLabel}</p>
              <p className="mt-1 text-3xl font-extrabold text-success">{config.scoreValue}</p>
              <p className="text-[11px] text-ink/50">{config.scoreHint}</p>
            </div>
            <div className="rounded-2xl bg-surface p-3">
              <p className="text-[10px] font-semibold uppercase text-ink/40">Verification</p>
              <p className="mt-1 text-sm font-bold text-ink">Level 3</p>
              <p className="text-[11px] text-ink/50">Fully Verified</p>
            </div>
          </div>

          <div className="mt-4 space-y-2 text-xs text-ink/60">
            {['Phone & email confirmed', 'NIN verified via NIMC (mock)', 'Face matched to NIN record'].map((t) => (
              <div key={t} className="flex items-center gap-2">
                <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                {t}
              </div>
            ))}
          </div>

          <div className="mt-4 flex items-center gap-2 rounded-xl bg-success-light px-3 py-2 text-xs text-success">
            <Lock className="h-3.5 w-3.5" />
            HID is yours — hotels never require it unless they turn verification on
          </div>
        </div>
      </div>

      <div className="px-5 py-5">
        <Button fullWidth size="lg" variant="accent" onClick={continueToApp}>
          {config.continueLabel}
        </Button>
      </div>
    </div>
  );
}
