import { Link } from 'react-router-dom';
import { CalendarDays, ChevronRight, MapPin } from 'lucide-react';
import { Badge } from '../../components/ui/Badge';
import { BOOKINGS, formatNaira } from '../../data/mock';

const statusColor: Record<string, string> = {
  upcoming: 'bg-accent-light text-accent',
  confirmed: 'bg-success-light text-success',
  completed: 'bg-surface text-ink/60',
  cancelled: 'bg-danger-light text-danger',
};

export function Bookings() {
  return (
    <div className="animate-fade-in pb-4">
      <header className="bg-card px-5 pb-4 pt-8 shadow-sm md:px-8 md:pt-10 lg:px-10">
        <h1 className="text-xl font-bold">Bookings</h1>
        <p className="text-sm text-ink/50">Your stays & leases</p>
      </header>
      <div className="grid gap-3 px-4 pt-4 sm:grid-cols-2 md:px-8 lg:px-10">
        {BOOKINGS.map((b) => (
          <Link
            key={b.id}
            to={`/market/property/${b.propertyId}`}
            className="flex gap-3 overflow-hidden rounded-2xl bg-card shadow-sm ring-1 ring-ink/10 transition hover:shadow-md"
          >
            <img src={b.image} alt="" className="h-28 w-24 object-cover" />
            <div className="flex flex-1 flex-col justify-center py-2 pr-3">
              <span className={`mb-1 w-fit rounded-full px-2 py-0.5 text-[10px] font-semibold capitalize ${statusColor[b.status]}`}>
                {b.status}
              </span>
              <p className="line-clamp-1 text-sm font-semibold">{b.propertyTitle}</p>
              <p className="mt-0.5 flex items-center gap-1 text-[11px] text-ink/50">
                <MapPin className="h-3 w-3" /> {b.location}
              </p>
              <p className="mt-1 flex items-center gap-1 text-[11px] text-ink/60">
                <CalendarDays className="h-3 w-3" />
                {b.checkIn} → {b.checkOut}
              </p>
              <div className="mt-1 flex items-center justify-between">
                <span className="text-sm font-bold">{formatNaira(b.amount)}</span>
                <ChevronRight className="h-4 w-4 text-ink/30" />
              </div>
            </div>
          </Link>
        ))}
        {BOOKINGS.length === 0 && (
          <div className="rounded-2xl bg-card p-8 text-center text-sm text-ink/50">
            No bookings yet. <Link to="/market/search" className="text-accent">Explore homes</Link>
          </div>
        )}
        <div className="rounded-2xl border border-dashed border-success/40 bg-success-light/50 p-4 text-center sm:col-span-2">
          <Badge kind="verified" pulse />
          <p className="mt-2 text-xs text-ink/60">
            HID is yours. Share when a rental needs trust. Hotels never require it unless that hotel turns verification on.
          </p>
        </div>
      </div>
    </div>
  );
}
