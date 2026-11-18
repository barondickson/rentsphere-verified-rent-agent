import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  CalendarDays,
  CreditCard,
  FileText,
  History,
  Lock,
} from 'lucide-react';
import { Badge } from '../../components/ui/Badge';
import { BOOKINGS, USER, formatNaira } from '../../data/mock';
import { HID_OWNER_COPY } from '../../lib/hid';
import { PrototypeModes } from '../../components/PrototypeModes';
import { ThemeToggle } from '../../components/ThemeToggle';
import { LogoutButton } from '../../components/auth/LogoutButton';
import { AddressSelfServe } from '../../components/AddressSelfServe';
import { AutoNudgeBanner } from '../../components/AutoNudgeBanner';
import { useAuth } from '../../lib/auth';

const tabs = [
  { id: 'history', label: 'History', icon: History },
  { id: 'bookings', label: 'Bookings', icon: CalendarDays },
  { id: 'payments', label: 'Payments', icon: CreditCard },
  { id: 'documents', label: 'Documents', icon: FileText },
] as const;

export function Profile() {
  const { session } = useAuth();
  const [tab, setTab] = useState<(typeof tabs)[number]['id']>('history');
  const [shareBanks, setShareBanks] = useState(true);
  const [shareLandlords, setShareLandlords] = useState(true);

  return (
    <div className="animate-fade-in pb-6">
      <header className="bg-gradient-to-br from-primary to-primary-light px-5 pb-8 pt-8 text-white md:px-8 md:pt-10 lg:px-10">
        <div className="mb-2 flex items-center justify-between gap-2">
          <h1 className="text-xl font-bold">Housing ID Profile</h1>
          <div className="flex items-center gap-2">
            <LogoutButton compact variant="onBrand" />
            <ThemeToggle variant="onBrand" compact />
          </div>
        </div>
        <div className="mt-4 flex items-center gap-3">
          <div className="flex h-14 w-14 items-center justify-center rounded-full bg-success text-lg font-bold pulse-verified">
            {USER.avatar}
          </div>
          <div>
            <p className="text-lg font-bold">{USER.name}</p>
            <p className="font-mono text-sm text-white/80">{USER.hid}</p>
            <div className="mt-1">
              <Badge kind="verified" label="Fully Verified" pulse />
            </div>
          </div>
        </div>
        <div className="mt-5 grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-white/10 p-3 backdrop-blur">
            <p className="text-[10px] uppercase tracking-wider text-white/50">Rental Score</p>
            <p className="text-3xl font-extrabold text-success">{USER.rentalScore}</p>
          </div>
          <div className="rounded-2xl bg-white/10 p-3 backdrop-blur">
            <p className="text-[10px] uppercase tracking-wider text-white/50">Level</p>
            <p className="mt-1 text-sm font-bold">Level 3</p>
            <p className="text-[11px] text-white/60">Person-owned HID · address on Tier 2</p>
          </div>
        </div>
        <p className="mt-4 max-w-lg text-xs text-white/65">{HID_OWNER_COPY}</p>
      </header>

      <AutoNudgeBanner />

      <div className="-mt-4 mx-auto max-w-3xl px-4 md:px-8 lg:px-10">
        <div className="mb-3 flex items-center justify-between rounded-2xl bg-card px-4 py-3 shadow-md ring-1 ring-ink/10">
          <div>
            <p className="text-sm font-semibold text-ink">Account</p>
            <p className="text-xs text-ink/50">
              {session ? `${session.email} · shared marketplace session` : 'Not signed in'}
            </p>
          </div>
          <LogoutButton />
        </div>
        <div className="mb-3">
          <AddressSelfServe
            accountKey={session?.email ?? USER.email}
            name={session?.name ?? USER.name}
            hid={USER.hid}
          />
        </div>
        <div className="mb-3 flex items-center justify-between rounded-2xl bg-card px-4 py-3 shadow-md ring-1 ring-ink/10">
          <div>
            <p className="text-sm font-semibold text-ink">Appearance</p>
            <p className="text-xs text-ink/50">Day / night mode</p>
          </div>
          <ThemeToggle />
        </div>
        <div className="flex gap-1 overflow-x-auto rounded-2xl bg-card p-1 shadow-md scrollbar-hide">
          {tabs.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`flex flex-1 flex-col items-center gap-0.5 rounded-xl px-2 py-2 text-[10px] font-semibold transition ${
                tab === id ? 'bg-primary text-white' : 'text-ink/50'
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
        </div>

        <div className="mt-4 rounded-2xl bg-card p-4 shadow-sm ring-1 ring-ink/10">
          {tab === 'history' && (
            <div className="space-y-3 text-sm">
              {[
                { t: 'HID issued', d: '30 Sep 2026', s: 'Success' },
                { t: 'Identity verified (NIN)', d: '30 Sep 2026', s: 'Success' },
                { t: 'Rental score recalculated', d: '28 Sep 2026', s: '82' },
                { t: 'Lease linked — Lekki Apt', d: '01 Jan 2026', s: 'Active' },
              ].map((row) => (
                <div key={row.t} className="flex items-center justify-between border-b border-ink/10 pb-2 last:border-0">
                  <div>
                    <p className="font-medium">{row.t}</p>
                    <p className="text-xs text-ink/50">{row.d}</p>
                  </div>
                  <span className="text-xs font-semibold text-success">{row.s}</span>
                </div>
              ))}
            </div>
          )}
          {tab === 'bookings' && (
            <div className="space-y-2 text-sm">
              {BOOKINGS.map((b) => (
                <Link key={b.id} to={`/market/property/${b.propertyId}`} className="block rounded-xl bg-surface p-3">
                  <p className="font-medium">{b.propertyTitle}</p>
                  <p className="text-xs text-ink/50 capitalize">{b.status} · {formatNaira(b.amount)}</p>
                </Link>
              ))}
            </div>
          )}
          {tab === 'payments' && (
            <div className="space-y-2 text-sm">
              {[
                { t: 'VI Waterfront Flat', a: 255000, d: 'Upcoming' },
                { t: 'Eko Hotels Deluxe', a: 240000, d: '12 Sep 2026' },
                { t: 'Lekki Phase 1 Lease', a: 4500000, d: '01 Jan 2026' },
              ].map((p) => (
                <div key={p.t} className="flex justify-between rounded-xl bg-surface p-3">
                  <div>
                    <p className="font-medium">{p.t}</p>
                    <p className="text-xs text-ink/50">{p.d}</p>
                  </div>
                  <span className="font-bold">{formatNaira(p.a)}</span>
                </div>
              ))}
            </div>
          )}
          {tab === 'documents' && (
            <div className="space-y-2 text-sm">
              {[
                'NIN Verification Certificate',
                'Digital Lease — Lekki Phase 1',
                'Booking Contract — VI Flat',
                'Payment Receipts (3)',
              ].map((d) => (
                <div key={d} className="flex items-center gap-2 rounded-xl bg-surface p-3">
                  <FileText className="h-4 w-4 text-ink" />
                  <span className="font-medium">{d}</span>
                  <Lock className="ml-auto h-3.5 w-3.5 text-ink/40" />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="mt-4 rounded-2xl bg-card p-4 shadow-sm ring-1 ring-ink/10">
          <div className="mb-3 flex items-center gap-2">
            <Lock className="h-4 w-4 text-ink" />
            <h3 className="font-bold text-sm">Privacy controls</h3>
          </div>
          <ToggleRow
            label="Share with banks"
            desc="Mortgage & loan verification"
            on={shareBanks}
            setOn={setShareBanks}
          />
          <ToggleRow
            label="Share with landlords"
            desc="Rental applications"
            on={shareLandlords}
            setOn={setShareLandlords}
          />
        </div>

        <div className="mt-4 space-y-2">
          <Link
            to="/landlord"
            className="flex items-center gap-2 rounded-xl bg-card px-4 py-3 text-sm font-medium shadow-sm ring-1 ring-ink/10"
          >
            <Building2 className="h-4 w-4" /> Landlord dashboard
          </Link>
          <div className="lg:hidden">
            <PrototypeModes compact />
          </div>
        </div>
      </div>
    </div>
  );
}

function ToggleRow({
  label,
  desc,
  on,
  setOn,
}: {
  label: string;
  desc: string;
  on: boolean;
  setOn: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between border-b border-ink/10 py-3 last:border-0">
      <div>
        <p className="text-sm font-medium">{label}</p>
        <p className="text-xs text-ink/50">{desc}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        onClick={() => setOn(!on)}
        className={`relative h-6 w-11 rounded-full transition ${on ? 'bg-success' : 'bg-primary/20'}`}
      >
        <span
          className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-card shadow transition ${
            on ? 'translate-x-5' : ''
          }`}
        />
      </button>
    </div>
  );
}
