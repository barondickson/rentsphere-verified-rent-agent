import { Building2, CheckCircle2, Handshake, Users } from 'lucide-react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { formatNaira, USER } from '../../data/mock';

const listings = [
  { id: 'a1', title: '3-Bed Lekki Terrace', clients: 4, status: 'Active' },
  { id: 'a2', title: 'Victoria Island Shortlet', clients: 2, status: 'Under offer' },
  { id: 'a3', title: 'Yaba Studio', clients: 7, status: 'Active' },
];

export function AgentDashboard() {
  return (
    <div className="animate-fade-in space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Agent Dashboard</h1>
          <p className="text-sm text-ink/50">
            Welcome, {USER.name} · Agent HID AG-5508-7721
          </p>
        </div>
        <Badge kind="verified" pulse />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { label: 'Active listings', value: '12', icon: Building2 },
          { label: 'Clients', value: '28', icon: Users },
          { label: 'Commission MTD', value: formatNaira(420000), icon: Handshake },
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
          <h3 className="font-bold">Brokered properties</h3>
          <Button size="sm" variant="accent">
            Add listing
          </Button>
        </div>
        <div className="space-y-3">
          {listings.map((l) => (
            <div
              key={l.id}
              className="flex items-center justify-between gap-3 rounded-xl bg-surface px-4 py-3"
            >
              <div>
                <p className="text-sm font-semibold">{l.title}</p>
                <p className="text-xs text-ink/50">
                  {l.clients} interested clients · {l.status}
                </p>
              </div>
              <CheckCircle2 className="h-4 w-4 text-success" />
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-2xl bg-primary p-5 text-white">
        <p className="text-xs uppercase tracking-widest text-white/50">Agent HID</p>
        <p className="mt-1 font-mono text-xl font-bold tracking-wider">AG-5508-7721</p>
        <p className="mt-2 text-sm text-white/70">
          Level 3 verified · Can request HID with consent
        </p>
      </div>
    </div>
  );
}
