import { CheckCircle2, ClipboardList, Star, Wrench } from 'lucide-react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { formatNaira, USER } from '../../data/mock';

const jobs = [
  { id: 'j1', title: 'Kitchen sink leak', area: 'Lekki', status: 'New', pay: 25000 },
  { id: 'j2', title: 'AC servicing', area: 'Ikoyi', status: 'In progress', pay: 40000 },
  { id: 'j3', title: 'Socket replacement', area: 'Yaba', status: 'Completed', pay: 12000 },
];

export function ArtisanDashboard() {
  return (
    <div className="animate-fade-in space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Artisan Dashboard</h1>
          <p className="text-sm text-ink/50">
            Welcome, {USER.name} · Artisan HID AR-3390-2156
          </p>
        </div>
        <Badge kind="verified" pulse />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { label: 'Open jobs', value: '5', icon: ClipboardList },
          { label: 'Service score', value: '86', icon: Star },
          { label: 'This month', value: formatNaira(185000), icon: Wrench },
        ].map((m) => (
          <div key={m.label} className="rounded-2xl bg-card p-5 shadow-sm ring-1 ring-ink/10">
            <m.icon className="mb-2 h-5 w-5 text-accent" />
            <p className="text-xs uppercase tracking-wider text-ink/40">{m.label}</p>
            <p className="mt-1 text-xl font-extrabold">{m.value}</p>
          </div>
        ))}
      </div>

      <div className="rounded-2xl bg-card p-5 shadow-sm ring-1 ring-ink/10">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-bold">Nearby requests</h3>
          <Button size="sm" variant="accent">
            Go available
          </Button>
        </div>
        <div className="space-y-3">
          {jobs.map((j) => (
            <div
              key={j.id}
              className="flex items-center justify-between gap-3 rounded-xl bg-surface px-4 py-3"
            >
              <div>
                <p className="text-sm font-semibold">{j.title}</p>
                <p className="text-xs text-ink/50">
                  {j.area} · {j.status}
                </p>
              </div>
              <div className="text-right">
                <p className="text-sm font-bold text-success">{formatNaira(j.pay)}</p>
                {j.status === 'Completed' && (
                  <span className="inline-flex items-center gap-1 text-[11px] text-success">
                    <CheckCircle2 className="h-3 w-3" /> Paid
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-2xl bg-primary p-5 text-white">
        <p className="text-xs uppercase tracking-widest text-white/50">Artisan HID</p>
        <p className="mt-1 font-mono text-xl font-bold tracking-wider">AR-3390-2156</p>
        <p className="mt-2 text-sm text-white/70">
          Level 3 verified · Visible when guests book services
        </p>
      </div>
    </div>
  );
}
