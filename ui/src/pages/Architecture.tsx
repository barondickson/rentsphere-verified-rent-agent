import { Link } from 'react-router-dom';
import { Lock, Shield, KeyRound, Database, Network } from 'lucide-react';
import { PrototypeModes } from '../components/PrototypeModes';
import { ThemeToggle } from '../components/ThemeToggle';

function Box({
  title,
  subtitle,
  tone,
  wide,
}: {
  title: string;
  subtitle?: string;
  tone: string;
  wide?: boolean;
}) {
  return (
    <div
      className={`rounded-2xl px-4 py-3 text-center shadow-md ${tone} ${wide ? 'min-w-[140px]' : 'min-w-[110px]'}`}
    >
      <p className="text-sm font-bold">{title}</p>
      {subtitle && <p className="mt-0.5 text-[10px] opacity-80">{subtitle}</p>}
    </div>
  );
}

function Arrow() {
  return (
    <div className="flex items-center px-1 text-ink/30">
      <div className="h-0.5 w-6 bg-current sm:w-10" />
      <div className="h-0 w-0 border-y-4 border-l-8 border-y-transparent border-l-current" />
    </div>
  );
}

function DownArrow() {
  return (
    <div className="flex flex-col items-center py-1 text-ink/30">
      <div className="h-6 w-0.5 bg-current" />
      <div className="h-0 w-0 border-x-4 border-t-8 border-x-transparent border-t-current" />
    </div>
  );
}

export function Architecture() {
  return (
    <div className="min-h-screen bg-surface">
      <header className="border-b border-ink/10 bg-card">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4">
          <Link to="/" className="flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-sm font-bold text-white">
              RS
            </div>
            <div>
              <p className="font-bold text-ink">RentSphere</p>
              <p className="text-[10px] text-ink/50">System Architecture</p>
            </div>
          </Link>
          <div className="flex items-center gap-3">
            <ThemeToggle compact />
            <Network className="h-5 w-5 text-ink/40" />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-8 px-4 py-8">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight">System Architecture</h1>
          <p className="mt-2 max-w-2xl text-sm text-ink/60">
            One responsive web app (PWA/Capacitor-ready) talks to a secured API gateway. Auth is anchored
            on Housing ID (HID). Listings and payments feed the Housing ID database. Partner verification
            APIs are operated separately from this marketplace.
          </p>
        </div>

        <div className="overflow-x-auto rounded-3xl bg-card p-6 shadow-sm ring-1 ring-ink/10">
          <div className="flex min-w-[720px] flex-col items-center gap-1">
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Box title="Mobile wrap" subtitle="Capacitor / PWA" tone="bg-accent text-white" />
              <Box title="Web App" subtitle="Market · Landlord · Hotel · Agent · Artisan" tone="bg-primary text-white" />
            </div>
            <DownArrow />
            <Box title="API Gateway" subtitle="Rate limit · TLS · Routing" tone="bg-primary-light text-white" wide />
            <DownArrow />

            <div className="flex flex-wrap items-center justify-center gap-2">
              <Box title="Auth (HID)" subtitle="OAuth2 · RBAC" tone="bg-success text-white" />
              <Arrow />
              <Box title="Listing Svc" subtitle="Search · Trust" tone="bg-[#1B4F72] text-white" />
              <Arrow />
              <Box title="Payment Svc" subtitle="Card · Transfer · Wallet" tone="bg-accent text-white" />
            </div>
            <DownArrow />
            <Box
              title="Housing ID Database"
              subtitle="Market users · Landlords · Scores · Contracts · Consent"
              tone="bg-primary text-white"
              wide
            />
            <DownArrow />
            <Box title="Verification API" subtitle="Partner integrations (separate portal)" tone="bg-success text-white" wide />
            <DownArrow />
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Box title="Banks" tone="bg-surface text-ink ring-1 ring-ink/15" />
              <Box title="Employers" tone="bg-surface text-ink ring-1 ring-ink/15" />
              <Box title="Hotels" tone="bg-surface text-ink ring-1 ring-ink/15" />
            </div>
          </div>

          <svg className="mt-6 h-2 w-full" viewBox="0 0 800 8" preserveAspectRatio="none">
            <defs>
              <linearGradient id="rsGrad" x1="0" x2="1">
                <stop offset="0%" stopColor="#0A2540" />
                <stop offset="50%" stopColor="#00A86B" />
                <stop offset="100%" stopColor="#FF7A00" />
              </linearGradient>
            </defs>
            <rect width="800" height="8" rx="4" fill="url(#rsGrad)" />
          </svg>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {[
            {
              icon: Lock,
              title: 'AES-256',
              body: 'PII, documents, and biometrics encrypted at rest. Transit protected with TLS 1.3.',
            },
            {
              icon: KeyRound,
              title: 'OAuth2',
              body: 'Partner apps authenticate with client credentials + user consent tokens for HID lookups.',
            },
            {
              icon: Shield,
              title: 'RBAC',
              body: 'Market, landlord, hotel, agent, and artisan roles enforce least-privilege access.',
            },
          ].map(({ icon: Icon, title, body }) => (
            <div key={title} className="rounded-2xl bg-card p-5 shadow-sm ring-1 ring-ink/10">
              <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-xl bg-success-light text-success">
                <Icon className="h-5 w-5" />
              </div>
              <h3 className="font-bold">{title}</h3>
              <p className="mt-1 text-sm text-ink/60">{body}</p>
            </div>
          ))}
        </div>

        <div className="rounded-3xl bg-primary p-6 text-white">
          <div className="mb-3 flex items-center gap-2">
            <Database className="h-5 w-5 text-success" />
            <h2 className="text-lg font-bold">Marketplace scope</h2>
          </div>
          <p className="text-sm text-white/70">
            This app is the housing marketplace (Market + role dashboards). Government registry and
            partner API selling are not part of this product surface.
          </p>
        </div>

        <PrototypeModes />
      </main>
    </div>
  );
}
