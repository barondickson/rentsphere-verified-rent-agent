import { Link, useLocation } from 'react-router-dom';

const modes = [
  { to: '/', label: 'Onboarding' },
  { to: '/market', label: 'Market' },
  { to: '/landlord', label: 'Landlord' },
  { to: '/hotel', label: 'Hotel' },
  { to: '/artisan', label: 'Artisan' },
  { to: '/agent', label: 'Agent' },
  { to: '/architecture', label: 'Architecture' },
];

export function PrototypeModes({ compact }: { compact?: boolean }) {
  const { pathname } = useLocation();
  return (
    <div className={`rounded-xl border border-ink/10 bg-card ${compact ? 'p-2' : 'p-3'}`}>
      <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-ink/40">
        Prototype modes
      </p>
      <div className="flex flex-wrap gap-1.5">
        {modes.map((m) => {
          const active =
            m.to === '/'
              ? pathname === '/' || pathname.startsWith('/onboarding')
              : pathname.startsWith(m.to);
          return (
            <Link
              key={m.to}
              to={m.to}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                active
                  ? 'bg-primary text-white'
                  : 'bg-surface text-ink/70 hover:bg-primary/10'
              }`}
            >
              {m.label}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
