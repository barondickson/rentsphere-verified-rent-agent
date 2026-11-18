import { useMemo, useState } from 'react';
import {
  BedDouble,
  Calendar,
  CheckCircle2,
  LogIn,
  LogOut,
  Settings2,
  Shield,
  Users,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { formatNaira, USER } from '../../data/mock';
import {
  HID_MODE_LABELS,
  HID_OWNER_COPY,
  HID_VERIFY_MODES,
  type HidVerifyMode,
} from '../../lib/hid';

type BookingRow = {
  id: string;
  guest: string;
  room: string;
  dates: string;
  hid: string | null;
  amount: number;
  status: 'arriving' | 'in-house' | 'checked-out' | 'confirmed';
  hidRequested?: boolean;
};

const INITIAL_BOOKINGS: BookingRow[] = [
  {
    id: 'hb1',
    guest: 'Baron Dickson',
    room: 'Deluxe 412',
    dates: '5–8 Oct',
    hid: null,
    amount: 360000,
    status: 'arriving',
  },
  {
    id: 'hb2',
    guest: 'Adaeze O.',
    room: 'Club 508',
    dates: '12–14 Sep',
    hid: 'RS-1102-4410',
    amount: 240000,
    status: 'checked-out',
  },
  {
    id: 'hb3',
    guest: 'Tunde B.',
    room: 'Suite 701',
    dates: '1–3 Oct',
    hid: null,
    amount: 450000,
    status: 'in-house',
  },
  {
    id: 'hb4',
    guest: 'Ngozi E.',
    room: 'Deluxe City 220',
    dates: '6–7 Oct',
    hid: null,
    amount: 190000,
    status: 'confirmed',
  },
];

const ROOMS = [
  { r: 'Deluxe Sea View 412', rate: 120000, s: 'Occupied' as const, g: 'A. Okonkwo' },
  { r: 'Club Room 508', rate: 95000, s: 'Arriving' as const, g: '—' },
  { r: 'Executive Suite 701', rate: 180000, s: 'In-house' as const, g: 'Tunde B.' },
  { r: 'Deluxe City 220', rate: 98000, s: 'Available' as const, g: '—' },
];

export function HotelDashboard() {
  const [hidMode, setHidMode] = useState<HidVerifyMode>('off');
  const [bookings, setBookings] = useState(INITIAL_BOOKINGS);
  const [verifyTarget, setVerifyTarget] = useState<string | null>(null);
  const [hidInput, setHidInput] = useState('');
  const [verifiedMsg, setVerifiedMsg] = useState<string | null>(null);

  const guests = useMemo(
    () => bookings.filter((b) => b.status === 'arriving' || b.status === 'in-house' || b.status === 'confirmed'),
    [bookings],
  );

  const requestHid = (id: string) => {
    setBookings((prev) =>
      prev.map((b) => (b.id === id ? { ...b, hidRequested: true } : b)),
    );
  };

  const setStatus = (id: string, status: BookingRow['status']) => {
    setBookings((prev) => prev.map((b) => (b.id === id ? { ...b, status } : b)));
  };

  const runVerify = (id: string) => {
    const value = hidInput.trim() || USER.hid;
    setBookings((prev) =>
      prev.map((b) => (b.id === id ? { ...b, hid: value, hidRequested: false } : b)),
    );
    setVerifiedMsg(`${USER.name} · Score ${USER.rentalScore}`);
    setVerifyTarget(null);
    setHidInput('');
  };

  const showHidTools = hidMode !== 'off';

  return (
    <div className="animate-fade-in space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Hotel Dashboard</h1>
          <p className="text-sm text-ink/50">Eko Hotels & Suites · Light ops</p>
        </div>
        <div className="rounded-2xl bg-card p-3 shadow-sm ring-1 ring-ink/10">
          <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-ink/40">
            <Settings2 className="h-3.5 w-3.5" /> HID verify
          </div>
          <div className="flex gap-1">
            {HID_VERIFY_MODES.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => {
                  setHidMode(m);
                  setVerifiedMsg(null);
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  hidMode === m
                    ? 'bg-accent text-white'
                    : 'bg-surface text-ink/60 hover:bg-primary/5'
                }`}
              >
                {HID_MODE_LABELS[m]}
              </button>
            ))}
          </div>
          <p className="mt-2 max-w-xs text-[11px] text-ink/45">
            Default Off. Guests can always book unless you set Required.
          </p>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { label: 'Rooms occupied', value: '148 / 180', icon: BedDouble },
          { label: 'Tonight arrivals', value: '24', icon: Users },
          { label: 'ADR', value: formatNaira(98000), icon: Calendar },
        ].map((m) => (
          <div key={m.label} className="rounded-2xl bg-card p-5 shadow-sm ring-1 ring-ink/10">
            <m.icon className="mb-2 h-5 w-5 text-accent" />
            <p className="text-xs uppercase tracking-wider text-ink/40">{m.label}</p>
            <p className="mt-1 text-xl font-extrabold">{m.value}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl bg-card p-5 shadow-sm ring-1 ring-ink/10">
          <h3 className="mb-4 font-bold">Rooms & rates</h3>
          <div className="space-y-2">
            {ROOMS.map((row) => (
              <div
                key={row.r}
                className="flex items-center justify-between rounded-xl bg-surface px-4 py-3 text-sm"
              >
                <div>
                  <p className="font-semibold">{row.r}</p>
                  <p className="text-xs text-ink/50">
                    {formatNaira(row.rate)}/night · Guest: {row.g}
                  </p>
                </div>
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                    row.s === 'Occupied' || row.s === 'In-house'
                      ? 'bg-success-light text-success'
                      : row.s === 'Arriving'
                        ? 'bg-accent-light text-accent'
                        : 'bg-card text-ink/50'
                  }`}
                >
                  {row.s}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-2xl bg-card p-5 shadow-sm ring-1 ring-ink/10">
            <h3 className="mb-2 font-bold">Calendar</h3>
            <div className="grid grid-cols-7 gap-1 text-center text-xs">
              {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d) => (
                <div key={d} className="py-1 font-semibold text-ink/40">
                  {d}
                </div>
              ))}
              {Array.from({ length: 30 }, (_, i) => i + 1).map((d) => (
                <div
                  key={d}
                  className={`rounded-lg py-2 ${
                    [5, 6, 7, 12, 13].includes(d)
                      ? 'bg-accent font-semibold text-white'
                      : 'bg-surface text-ink/70'
                  }`}
                >
                  {d}
                </div>
              ))}
            </div>
            <p className="mt-2 text-[11px] text-ink/40">Orange = high occupancy nights</p>
          </div>

          {showHidTools && (
            <div className="rounded-2xl bg-card p-5 shadow-sm ring-1 ring-ink/10">
              <div className="mb-2 flex items-center gap-2">
                <Shield className="h-4 w-4" />
                <h3 className="font-bold">
                  {hidMode === 'required' ? 'Guest HID verify' : 'Request HID verify'}
                </h3>
              </div>
              <p className="mb-3 text-xs text-ink/50">{HID_OWNER_COPY}</p>
              {verifyTarget ? (
                <div className="space-y-2">
                  <input
                    value={hidInput}
                    onChange={(e) => setHidInput(e.target.value)}
                    placeholder="RS-2349-XXXX"
                    className="w-full rounded-xl border border-ink/15 px-3 py-2.5 font-mono text-sm"
                  />
                  <div className="flex gap-2">
                    <Button size="sm" onClick={() => runVerify(verifyTarget)}>
                      Verify
                    </Button>
                    <Button size="sm" variant="secondary" onClick={() => setVerifyTarget(null)}>
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-ink/45">
                  Use Request HID on a booking below
                  {hidMode === 'optional' ? ' (guest can decline)' : ''}.
                </p>
              )}
              {verifiedMsg && (
                <div className="mt-3 rounded-xl bg-success-light p-3 text-sm">
                  <div className="flex items-center gap-2 font-semibold text-success">
                    <CheckCircle2 className="h-4 w-4" />
                    <Badge kind="verified" pulse /> Guest cleared
                  </div>
                  <p className="mt-1">{verifiedMsg}</p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="rounded-2xl bg-card p-5 shadow-sm ring-1 ring-ink/10">
        <h3 className="mb-3 font-bold">Guest list</h3>
        <div className="space-y-2">
          {guests.map((g) => (
            <div
              key={g.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-surface px-4 py-3 text-sm"
            >
              <div>
                <p className="font-semibold">{g.guest}</p>
                <p className="text-xs text-ink/50">
                  {g.room} · {g.dates}
                  {g.hid ? ` · ${g.hid}` : showHidTools ? ' · No HID shared' : ''}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-card px-2 py-0.5 text-[10px] font-semibold capitalize text-ink/60 ring-1 ring-ink/10">
                  {g.status.replace('-', ' ')}
                </span>
                {g.status === 'arriving' || g.status === 'confirmed' ? (
                  <Button size="sm" variant="secondary" onClick={() => setStatus(g.id, 'in-house')}>
                    <LogIn className="h-3.5 w-3.5" /> Check-in
                  </Button>
                ) : null}
                {g.status === 'in-house' ? (
                  <Button size="sm" variant="secondary" onClick={() => setStatus(g.id, 'checked-out')}>
                    <LogOut className="h-3.5 w-3.5" /> Check-out
                  </Button>
                ) : null}
                {showHidTools && !g.hid && (
                  <Button
                    size="sm"
                    variant={g.hidRequested ? 'secondary' : 'accent'}
                    onClick={() => {
                      requestHid(g.id);
                      setVerifyTarget(g.id);
                    }}
                  >
                    {g.hidRequested ? 'Pending HID' : 'Request HID verify'}
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-2xl bg-card p-5 shadow-sm ring-1 ring-ink/10">
        <h3 className="mb-3 font-bold">Bookings</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-xs uppercase text-ink/40">
              <tr>
                <th className="pb-2 font-semibold">Guest</th>
                <th className="pb-2 font-semibold">Room</th>
                <th className="pb-2 font-semibold">Dates</th>
                <th className="pb-2 font-semibold">Status</th>
                {showHidTools && <th className="pb-2 font-semibold">HID</th>}
                <th className="pb-2 font-semibold">Amount</th>
                {showHidTools && <th className="pb-2 font-semibold" />}
              </tr>
            </thead>
            <tbody>
              {bookings.map((row) => (
                <tr key={row.id} className="border-t border-ink/10">
                  <td className="py-2.5 font-medium">{row.guest}</td>
                  <td className="py-2.5">{row.room}</td>
                  <td className="py-2.5">{row.dates}</td>
                  <td className="py-2.5 capitalize">{row.status.replace('-', ' ')}</td>
                  {showHidTools && (
                    <td className="py-2.5 font-mono text-xs">{row.hid ?? (row.hidRequested ? 'Requested' : '—')}</td>
                  )}
                  <td className="py-2.5 font-semibold">{formatNaira(row.amount)}</td>
                  {showHidTools && (
                    <td className="py-2.5 text-right">
                      {!row.hid && (
                        <button
                          type="button"
                          className="text-xs font-semibold text-accent hover:underline"
                          onClick={() => {
                            requestHid(row.id);
                            setVerifyTarget(row.id);
                          }}
                        >
                          Request HID
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {hidMode === 'off' && (
          <p className="mt-3 text-xs text-ink/45">
            HID column hidden while setting is Off. Guests book without verification.
          </p>
        )}
      </div>
    </div>
  );
}
