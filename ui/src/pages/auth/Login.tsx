import { useMemo, useState } from 'react';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { KeyRound, Mail, Phone, Shield } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import {
  DEMO_ACCOUNTS,
  DEMO_OTP,
  findDemoAccount,
  normalizeContact,
  useAuth,
} from '../../lib/auth';
import { ONBOARDING_ROLES, parseRole, ROLE_CONFIG, type OnboardingRole } from '../../lib/roles';

type Mode = 'password' | 'otp';

export function Login() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { login, session, destinationFor } = useAuth();

  const hintRole = parseRole(params.get('role'));
  const from = params.get('from');

  const [mode, setMode] = useState<Mode>('password');
  const [contact, setContact] = useState(DEMO_ACCOUNTS[0].email);
  const [password, setPassword] = useState('demo1234');
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState(DEMO_OTP);
  const [preferredRole, setPreferredRole] = useState<OnboardingRole>(hintRole);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const roleChips = useMemo(
    () =>
      ONBOARDING_ROLES.map((id) => ({
        id,
        label: ROLE_CONFIG[id].shortLabel,
      })),
    [],
  );

  // Already logged in → go to marketplace shell
  if (session) {
    const dest = from && from.startsWith('/') ? from : destinationFor(session.preferredRole);
    return <Navigate to={dest} replace />;
  }

  const finishLogin = (opts: {
    name: string;
    email: string;
    phone: string;
    onboarded: boolean;
    preferredRole: OnboardingRole;
  }) => {
    login({
      name: opts.name,
      email: opts.email,
      phone: opts.phone,
      onboarded: opts.onboarded,
      preferredRole: opts.preferredRole,
    });
    const dest =
      from && from.startsWith('/') ? from : ROLE_CONFIG[opts.preferredRole].destination;
    navigate(dest, { replace: true });
  };

  const onPasswordLogin = async () => {
    setError('');
    setBusy(true);
    await new Promise((r) => setTimeout(r, 400));
    const demo = findDemoAccount(contact, password);
    if (!demo) {
      // Prototype: any email/phone + password length ≥ 6 works as a soft account (not onboarded)
      const key = normalizeContact(contact);
      if (key.includes('@') || key.replace(/\D/g, '').length >= 10) {
        if (password.length < 6) {
          setError('Password must be at least 6 characters (demo).');
          setBusy(false);
          return;
        }
        finishLogin({
          name: key.includes('@') ? key.split('@')[0] : 'RentSphere User',
          email: key.includes('@') ? contact.trim() : `${key.replace(/\D/g, '')}@rentsphere.ng`,
          phone: key.includes('@') ? '+2348000000000' : contact.trim(),
          onboarded: false,
          preferredRole,
        });
        setBusy(false);
        return;
      }
      setError('Unknown account. Use a demo email/phone or sign up via Get started.');
      setBusy(false);
      return;
    }
    finishLogin({
      name: demo.name,
      email: demo.email,
      phone: demo.phone,
      onboarded: demo.onboarded,
      preferredRole: preferredRole || demo.preferredRole,
    });
    setBusy(false);
  };

  const onSendOtp = async () => {
    setError('');
    const demo = findDemoAccount(contact);
    const key = normalizeContact(contact);
    if (!demo && !(key.includes('@') || key.replace(/\D/g, '').length >= 10)) {
      setError('Enter a valid email or Nigerian phone.');
      return;
    }
    setBusy(true);
    await new Promise((r) => setTimeout(r, 500));
    setOtpSent(true);
    setOtp(DEMO_OTP);
    setBusy(false);
  };

  const onVerifyOtp = async () => {
    setError('');
    setBusy(true);
    await new Promise((r) => setTimeout(r, 400));
    if (otp.trim() !== DEMO_OTP) {
      setError(`Invalid OTP. Demo code is ${DEMO_OTP}.`);
      setBusy(false);
      return;
    }
    const demo = findDemoAccount(contact);
    if (demo) {
      finishLogin({
        name: demo.name,
        email: demo.email,
        phone: demo.phone,
        onboarded: demo.onboarded,
        preferredRole: preferredRole || demo.preferredRole,
      });
    } else {
      const key = normalizeContact(contact);
      finishLogin({
        name: key.includes('@') ? key.split('@')[0] : 'RentSphere User',
        email: key.includes('@') ? contact.trim() : `${key.replace(/\D/g, '')}@rentsphere.ng`,
        phone: key.includes('@') ? '+2348000000000' : contact.trim(),
        onboarded: false,
        preferredRole,
      });
    }
    setBusy(false);
  };

  const fillDemo = (email: string) => {
    setContact(email);
    setPassword('demo1234');
    setError('');
    const demo = DEMO_ACCOUNTS.find((a) => a.email === email);
    if (demo) setPreferredRole(demo.preferredRole);
  };

  return (
    <div className="mx-auto flex min-h-[100dvh] w-full max-w-lg flex-col animate-fade-in md:min-h-0 md:py-6">
      <div className="bg-primary px-5 pb-8 pt-10 text-white md:rounded-2xl md:pt-8">
        <div className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-white/80">
          <Shield className="h-3 w-3" /> Marketplace login
        </div>
        <h1 className="mt-1 text-2xl font-bold">Welcome back</h1>
        <p className="mt-1 text-sm text-white/70">
          One account for Market, Landlord, Hotel, Agent &amp; Artisan. Login skips NIN + face if
          you already onboarded.
        </p>
      </div>

      <div className="flex-1 space-y-4 px-5 py-5">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink/40">
            Continue into
          </p>
          <div className="flex flex-wrap gap-1.5">
            {roleChips.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                onClick={() => setPreferredRole(id)}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                  preferredRole === id
                    ? 'bg-primary text-white'
                    : 'bg-surface text-ink/70 ring-1 ring-ink/10 hover:bg-primary/10'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex gap-1 rounded-xl bg-surface p-1">
          <button
            type="button"
            onClick={() => {
              setMode('password');
              setOtpSent(false);
              setError('');
            }}
            className={`flex-1 rounded-lg py-2 text-xs font-semibold ${
              mode === 'password' ? 'bg-card text-ink shadow-sm' : 'text-ink/50'
            }`}
          >
            Email / phone + password
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('otp');
              setError('');
            }}
            className={`flex-1 rounded-lg py-2 text-xs font-semibold ${
              mode === 'otp' ? 'bg-card text-ink shadow-sm' : 'text-ink/50'
            }`}
          >
            OTP (mock)
          </button>
        </div>

        <label className="block">
          <span className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-ink/60">
            {contact.includes('@') ? <Mail className="h-3.5 w-3.5" /> : <Phone className="h-3.5 w-3.5" />}
            Email or phone
          </span>
          <input
            value={contact}
            onChange={(e) => setContact(e.target.value)}
            autoComplete="username"
            className="w-full rounded-xl border border-ink/15 bg-card px-4 py-3 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
            placeholder="market@rentsphere.ng"
          />
        </label>

        {mode === 'password' && (
          <label className="block">
            <span className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-ink/60">
              <KeyRound className="h-3.5 w-3.5" /> Password
            </span>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              className="w-full rounded-xl border border-ink/15 bg-card px-4 py-3 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
            />
          </label>
        )}

        {mode === 'otp' && otpSent && (
          <label className="block">
            <span className="mb-1.5 text-xs font-semibold text-ink/60">OTP code</span>
            <input
              inputMode="numeric"
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
              className="w-full rounded-xl border border-ink/15 bg-card px-4 py-3 font-mono text-sm tracking-widest outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
              placeholder="6 digits"
            />
            <p className="mt-1.5 text-xs text-ink/50">Demo OTP: {DEMO_OTP}</p>
          </label>
        )}

        {error && <p className="text-xs font-medium text-accent">{error}</p>}

        <div className="rounded-xl bg-primary/5 p-3">
          <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-ink/40">
            Demo credentials (password: demo1234)
          </p>
          <div className="flex flex-wrap gap-1.5">
            {DEMO_ACCOUNTS.map((a) => (
              <button
                key={a.email}
                type="button"
                onClick={() => fillDemo(a.email)}
                className="rounded-lg bg-card px-2 py-1 text-[11px] font-medium text-ink ring-1 ring-ink/10 hover:ring-accent/40"
              >
                {ROLE_CONFIG[a.preferredRole].shortLabel}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="space-y-2 border-t border-ink/10 bg-card px-5 py-4 md:rounded-b-2xl">
        {mode === 'password' && (
          <Button fullWidth size="lg" disabled={busy} onClick={() => void onPasswordLogin()}>
            {busy ? 'Signing in…' : 'Log in'}
          </Button>
        )}
        {mode === 'otp' && !otpSent && (
          <Button fullWidth size="lg" disabled={busy} onClick={() => void onSendOtp()}>
            {busy ? 'Sending…' : 'Send OTP'}
          </Button>
        )}
        {mode === 'otp' && otpSent && (
          <Button fullWidth size="lg" disabled={busy} onClick={() => void onVerifyOtp()}>
            {busy ? 'Verifying…' : 'Verify OTP & log in'}
          </Button>
        )}
        <p className="text-center text-xs text-ink/50">
          New here?{' '}
          <Link
            to={`/onboarding/verify?role=${preferredRole}`}
            className="font-semibold text-accent"
          >
            Get started
          </Link>{' '}
          (NIN + face for Market identity)
        </p>
        <Link to="/" className="block text-center text-xs font-medium text-ink/40 hover:text-ink">
          ← Back to welcome
        </Link>
      </div>
    </div>
  );
}
