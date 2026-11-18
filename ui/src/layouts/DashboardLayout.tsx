import { Link, NavLink, Outlet } from 'react-router-dom';
import type { LucideIcon } from 'lucide-react';
import { Home, Building2, Hotel, Network } from 'lucide-react';
import { PrototypeModes } from '../components/PrototypeModes';
import { ThemeToggle } from '../components/ThemeToggle';
import { LogoutButton } from '../components/auth/LogoutButton';
import { useAuth } from '../lib/auth';

interface NavItem {
  to: string;
  label: string;
  icon: LucideIcon;
}

interface Props {
  title: string;
  nav: NavItem[];
  brandColor?: string;
}

export function DashboardLayout({ title, nav, brandColor = 'bg-primary' }: Props) {
  const { session } = useAuth();

  return (
    <div className="flex min-h-screen bg-surface">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-ink/10 bg-card p-4 md:flex">
        <Link to="/" className="mb-6 flex items-center gap-2 px-2">
          <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${brandColor} text-white font-bold`}>
            RS
          </div>
          <div>
            <p className="text-sm font-bold text-ink">RentSphere</p>
            <p className="text-[10px] text-ink/50">{title}</p>
          </div>
        </Link>
        <nav className="flex flex-1 flex-col gap-1">
          {nav.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to.split('/').length <= 2}
              className={({ isActive }) =>
                `flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  isActive ? 'bg-primary text-white' : 'text-ink/70 hover:bg-surface'
                }`
              }
            >
              <Icon className="h-4 w-4" />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-4 space-y-2">
          {session && (
            <div className="rounded-xl bg-surface px-3 py-2">
              <p className="truncate text-xs font-semibold text-ink">{session.name}</p>
              <p className="truncate text-[10px] text-ink/45">{session.email}</p>
              <div className="mt-2">
                <LogoutButton variant="sidebar" compact />
              </div>
            </div>
          )}
          <div className="px-1">
            <ThemeToggle />
          </div>
          <PrototypeModes compact />
          <div className="flex flex-wrap gap-1 px-1 text-[10px] text-ink/40">
            <Link to="/landlord" className="hover:text-ink"><Building2 className="inline h-3 w-3" /></Link>
            <Link to="/hotel" className="hover:text-ink"><Hotel className="inline h-3 w-3" /></Link>
            <Link to="/architecture" className="hover:text-ink"><Network className="inline h-3 w-3" /></Link>
            <Link to="/market" className="hover:text-ink"><Home className="inline h-3 w-3" /></Link>
          </div>
        </div>
      </aside>
      <main className="flex-1 overflow-auto">
        <div className="border-b border-ink/10 bg-card px-4 py-3 md:hidden">
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="font-bold text-ink">RentSphere · {title}</p>
            <div className="flex items-center gap-2">
              <ThemeToggle compact />
              <LogoutButton compact />
              <Link to="/market" className="text-xs text-accent">Market</Link>
            </div>
          </div>
          <PrototypeModes compact />
        </div>
        <div className="hidden items-center justify-end gap-2 border-b border-ink/5 bg-card/50 px-8 py-3 md:flex">
          {session && (
            <p className="mr-auto text-xs text-ink/50">
              Signed in · <span className="font-medium text-ink">{session.name}</span>
            </p>
          )}
          <LogoutButton compact />
        </div>
        <div className="p-4 md:p-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
