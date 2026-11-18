import { Link } from 'react-router-dom';
import { Bell, ChevronRight, MapPin, Search, Wrench } from 'lucide-react';
import { ThemeToggle } from '../../components/ThemeToggle';
import { LogoutButton } from '../../components/auth/LogoutButton';
import { useAuth } from '../../lib/auth';
import { PropertyCard } from '../../components/ui/PropertyCard';
import { PROPERTIES, USER } from '../../data/mock';
import { AutoNudgeBanner } from '../../components/AutoNudgeBanner';

export function Home() {
  const { session } = useAuth();
  const featured = PROPERTIES.filter((p) => p.featured && p.verified);
  const hotels = PROPERTIES.filter((p) => p.type === 'hotel');
  const longTerm = PROPERTIES.filter((p) => p.priceUnit === 'year' && p.verified);

  return (
    <div className="animate-fade-in pb-4">
      <header className="bg-primary px-5 pb-5 pt-8 text-white md:px-8 md:pt-10 lg:px-10">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-white/60">Good morning</p>
            <p className="font-semibold">{(session?.name ?? USER.name).split(' ')[0]} 👋</p>
          </div>
          <div className="flex items-center gap-2">
            <LogoutButton compact variant="onBrand" />
            <ThemeToggle variant="onBrand" compact />
            <button type="button" className="rounded-full bg-white/10 p-2 transition hover:bg-white/20" aria-label="Notifications">
              <Bell className="h-5 w-5" />
            </button>
          </div>
        </div>
        <div className="mb-3 flex items-center gap-1 text-xs text-white/70">
          <MapPin className="h-3.5 w-3.5 text-accent" />
          Lagos, Nigeria
        </div>
        <Link
          to="/market/search"
          className="flex max-w-xl items-center gap-3 rounded-2xl bg-card px-4 py-3 text-sm text-ink/50 shadow-lg transition hover:shadow-xl"
        >
          <Search className="h-4 w-4 text-ink" />
          Search verified homes, hotels…
        </Link>
      </header>

      <AutoNudgeBanner />

      <section className="mt-5 px-4 md:px-8 lg:px-10">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-bold">Featured Verified</h2>
          <Link to="/market/search" className="flex items-center text-xs font-medium text-accent hover:underline">
            See all <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide md:grid md:grid-cols-3 md:overflow-visible lg:grid-cols-4">
          {featured.map((p) => (
            <PropertyCard key={p.id} property={p} compact />
          ))}
        </div>
      </section>

      <section className="mt-5 px-4 md:px-8 lg:px-10">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-bold">Hotels Near You</h2>
          <Link to="/market/search?type=hotel" className="flex items-center text-xs font-medium text-accent hover:underline">
            See all <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide md:grid md:grid-cols-3 md:overflow-visible lg:grid-cols-4">
          {hotels.map((p) => (
            <PropertyCard key={p.id} property={p} compact />
          ))}
        </div>
      </section>

      <section className="mt-5 px-4 md:px-8 lg:px-10">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-bold">Long-Term Rentals</h2>
          <Link to="/market/search?type=apartment" className="flex items-center text-xs font-medium text-accent hover:underline">
            See all <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {longTerm.slice(0, 4).map((p) => (
            <PropertyCard key={p.id} property={p} />
          ))}
        </div>
      </section>

      <section className="mt-5 px-4 md:px-8 lg:px-10">
        <Link
          to="/market/services"
          className="flex max-w-2xl items-center gap-4 rounded-2xl bg-gradient-to-r from-primary to-primary-light p-4 text-white shadow-md transition hover:shadow-lg"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent">
            <Wrench className="h-6 w-6" />
          </div>
          <div className="flex-1">
            <p className="font-bold">Book an Artisan</p>
            <p className="text-xs text-white/70">Plumbing, electrical, cleaning & more</p>
          </div>
          <ChevronRight className="h-5 w-5 text-white/60" />
        </Link>
      </section>
    </div>
  );
}
