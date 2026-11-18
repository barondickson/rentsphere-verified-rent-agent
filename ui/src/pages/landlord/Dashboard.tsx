import { useState } from 'react';
import {
  Activity,
  Building2,
  CheckCircle2,
  Plus,
  Search,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { AddressSelfServe } from '../../components/AddressSelfServe';
import { formatNaira, USER } from '../../data/mock';
import { useAuth } from '../../lib/auth';
import {
  getLandlordProperties,
  markPropertySold,
  type LandlordPropertyRow,
} from '../../lib/addressSelfServe';

const LANDLORD_HID = 'LL-4821-3301';

export function LandlordDashboard() {
  const { session } = useAuth();
  const [hidQuery, setHidQuery] = useState('');
  const [hidResult, setHidResult] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [requestHid, setRequestHid] = useState(false);
  const [properties, setProperties] = useState<LandlordPropertyRow[]>(() => getLandlordProperties());
  const [soldFlash, setSoldFlash] = useState<string | null>(null);

  const accountKey = session?.email ?? 'landlord@rentsphere.ng';
  const displayName = session?.name ?? 'Ada Landlord';

  function onSold(p: LandlordPropertyRow) {
    if (!p.ownerLinked || p.status === 'Sold') return;
    const ok = window.confirm(
      `Mark “${p.title}” as sold? This unlinks mock ownership from your person HID (${LANDLORD_HID}). Your Housing ID is not deleted.`,
    );
    if (!ok) return;
    const next = markPropertySold(p.id);
    setProperties(next);
    setSoldFlash(`${p.title} marked Sold · ownership unlinked · person HID kept`);
    window.setTimeout(() => setSoldFlash(null), 4000);
  }

  return (
    <div className="animate-fade-in space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Landlord Dashboard</h1>
          <p className="text-sm text-ink/50">
            Welcome back · {displayName} · {LANDLORD_HID}
          </p>
        </div>
        <Button variant="accent" onClick={() => setShowAdd(!showAdd)}>
          <Plus className="h-4 w-4" /> Add Property
        </Button>
      </div>

      <AddressSelfServe accountKey={accountKey} name={displayName} hid={LANDLORD_HID} />

      {showAdd && (
        <div className="rounded-2xl bg-card p-5 shadow-sm ring-1 ring-ink/10">
          <h3 className="mb-3 font-bold">Add Property (mock)</h3>
          <div className="grid gap-3 md:grid-cols-2">
            <input placeholder="Title" className="rounded-xl border border-ink/15 px-3 py-2.5 text-sm" defaultValue="New Lekki 2-Bed" />
            <input placeholder="Location" className="rounded-xl border border-ink/15 px-3 py-2.5 text-sm" defaultValue="Lekki Phase 1" />
            <input placeholder="Annual rent (₦)" className="rounded-xl border border-ink/15 px-3 py-2.5 text-sm" defaultValue="2800000" />
            <input placeholder="Beds" className="rounded-xl border border-ink/15 px-3 py-2.5 text-sm" defaultValue="2" />
          </div>
          <div className="mt-3 flex gap-2">
            <Button size="sm" onClick={() => setShowAdd(false)}>Save draft</Button>
            <Button size="sm" variant="secondary" onClick={() => setShowAdd(false)}>Cancel</Button>
          </div>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label: 'Monthly Earnings', value: formatNaira(1850000), icon: Wallet, tone: 'text-accent' },
          { label: 'Occupancy', value: '92%', icon: TrendingUp, tone: 'text-success' },
          {
            label: 'Properties',
            value: String(properties.filter((p) => p.ownerLinked).length),
            icon: Building2,
            tone: 'text-ink',
          },
          { label: 'Active renters', value: '11', icon: Users, tone: 'text-ink' },
        ].map((m) => (
          <div key={m.label} className="rounded-2xl bg-card p-5 shadow-sm ring-1 ring-ink/10">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-ink/40">{m.label}</p>
              <m.icon className={`h-5 w-5 ${m.tone}`} />
            </div>
            <p className="text-2xl font-extrabold">{m.value}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <div className="rounded-2xl bg-card p-5 shadow-sm ring-1 ring-ink/10">
            <h3 className="mb-2 font-bold">Your Properties</h3>
            <p className="mb-4 text-xs text-ink/45">
              Optional: mark sold to unlink mock ownership from your person HID (HID is never deleted).
            </p>
            {soldFlash && (
              <div className="mb-3 flex items-start gap-2 rounded-xl bg-success-light px-3 py-2 text-xs font-medium text-success">
                <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                {soldFlash}
              </div>
            )}
            <div className="space-y-3">
              {properties.map((p) => (
                <div
                  key={p.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-surface px-4 py-3"
                >
                  <div>
                    <p className="text-sm font-semibold">{p.title}</p>
                    <p className="text-xs text-ink/50">
                      {p.priceLabel}
                      {!p.ownerLinked && ' · ownership unlinked'}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        p.status === 'Occupied'
                          ? 'bg-success-light text-success'
                          : p.status === 'Sold'
                            ? 'bg-ink/10 text-ink/50'
                            : 'bg-accent-light text-accent'
                      }`}
                    >
                      {p.status}
                    </span>
                    {p.ownerLinked && p.status !== 'Sold' && (
                      <Button size="sm" variant="ghost" onClick={() => onSold(p)}>
                        I sold this property
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl bg-card p-5 shadow-sm ring-1 ring-ink/10">
            <div className="mb-4 flex items-center gap-2">
              <Activity className="h-4 w-4 text-ink" />
              <h3 className="font-bold">Recent Activity</h3>
            </div>
            <ul className="space-y-3 text-sm">
              {[
                'HID RS-2349-8812 verified for Lekki Apt',
                'Rent payment received — ₦375,000',
                'Document re-verified for Yaba Studio',
                'New enquiry from VI short-let guest',
              ].map((a) => (
                <li key={a} className="flex gap-2 border-b border-ink/10 pb-2 last:border-0">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                  {a}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="rounded-2xl bg-card p-5 shadow-sm ring-1 ring-ink/10">
          <div className="mb-3 flex items-center gap-2">
            <Search className="h-4 w-4" />
            <h3 className="font-bold">Request HID before accept</h3>
          </div>
          <p className="mb-3 text-xs text-ink/50">
            Optional. Encourage trust for long-stay rentals — only gate booking when you turn this on.
          </p>
          <div className="mb-4 flex items-center justify-between rounded-xl bg-surface px-3 py-2.5">
            <div>
              <p className="text-sm font-medium">Require HID on applications</p>
              <p className="text-[11px] text-ink/45">
                {requestHid ? 'Required before accept' : 'Off — applicants can apply without sharing'}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={requestHid}
              onClick={() => setRequestHid(!requestHid)}
              className={`relative h-6 w-11 rounded-full transition ${requestHid ? 'bg-success' : 'bg-primary/20'}`}
            >
              <span
                className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-card shadow transition ${
                  requestHid ? 'translate-x-5' : ''
                }`}
              />
            </button>
          </div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-ink/40">Lookup (with consent)</p>
          <div className="flex gap-2">
            <input
              value={hidQuery}
              onChange={(e) => setHidQuery(e.target.value)}
              placeholder="RS-2349-XXXX"
              className="flex-1 rounded-xl border border-ink/15 px-3 py-2.5 font-mono text-sm"
            />
            <Button size="sm" onClick={() => setHidResult(true)}>
              Verify
            </Button>
          </div>
          {hidResult && (
            <div className="mt-4 rounded-xl bg-success-light p-4">
              <div className="mb-2 flex items-center gap-2">
                <Badge kind="verified" pulse />
                <span className="text-sm font-bold">Match found</span>
              </div>
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-ink/60">Name</span>
                  <span className="font-medium">{USER.name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink/60">HID</span>
                  <span className="font-mono">{USER.hid}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink/60">Score</span>
                  <span className="font-bold text-success">{USER.rentalScore}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink/60">Level</span>
                  <span>Level 3</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
