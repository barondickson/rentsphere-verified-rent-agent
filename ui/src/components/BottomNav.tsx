import { NavLink } from 'react-router-dom';
import { Home, Search, CalendarDays, Wrench, User } from 'lucide-react';

const items = [
  { to: '/market', label: 'Home', icon: Home },
  { to: '/market/search', label: 'Search', icon: Search },
  { to: '/market/bookings', label: 'Bookings', icon: CalendarDays },
  { to: '/market/services', label: 'Services', icon: Wrench },
  { to: '/market/profile', label: 'Profile', icon: User },
];

export function BottomNav() {
  return (
    <nav className="sticky bottom-0 z-40 border-t border-ink/10 bg-card/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-around px-1 pb-[env(safe-area-inset-bottom)] pt-1">
        {items.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex flex-1 flex-col items-center gap-0.5 py-2 text-[10px] font-medium transition ${
                isActive ? 'text-accent' : 'text-ink/45 hover:text-ink'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <Icon className={`h-5 w-5 ${isActive ? 'stroke-[2.5]' : ''}`} />
                {label}
              </>
            )}
          </NavLink>
        ))}
      </div>
    </nav>
  );
}
