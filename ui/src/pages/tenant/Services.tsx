import { useState } from 'react';
import { CheckCircle2, MapPin, Star, Wrench } from 'lucide-react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { ARTISANS, formatNaira } from '../../data/mock';

const categories = ['All', 'Plumbing', 'Electrical', 'Cleaning', 'Repairs'] as const;

export function Services() {
  const [cat, setCat] = useState<(typeof categories)[number]>('All');
  const [requested, setRequested] = useState<string | null>(null);

  const list = ARTISANS.filter((a) => cat === 'All' || a.category === cat);

  return (
    <div className="animate-fade-in pb-4">
      <header className="bg-primary px-5 pb-5 pt-8 text-white md:px-8 md:pt-10 lg:px-10">
        <div className="mb-1 flex items-center gap-2">
          <Wrench className="h-5 w-5 text-accent" />
          <h1 className="text-xl font-bold">Artisan Services</h1>
        </div>
        <p className="text-sm text-white/70">Verified tradespeople near you</p>
      </header>

      <div className="sticky top-0 z-10 bg-surface/95 px-4 py-3 backdrop-blur md:px-8 lg:px-10">
        <div className="flex gap-2 overflow-x-auto scrollbar-hide">
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCat(c)}
              className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold ${
                cat === c ? 'bg-primary text-white' : 'bg-card text-ink/70 shadow-sm'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-3 px-4 sm:grid-cols-2 md:px-8 lg:px-10">
        {list.map((a) => (
          <div key={a.id} className="rounded-2xl bg-card p-3 shadow-sm ring-1 ring-ink/10">
            <div className="flex gap-3">
              <img src={a.image} alt="" className="h-16 w-16 rounded-xl object-cover" />
              <div className="flex-1">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold">{a.name}</p>
                    <p className="text-xs text-ink/50">{a.category}</p>
                  </div>
                  {a.verified && <Badge kind="verified" pulse />}
                </div>
                <div className="mt-1 flex items-center gap-3 text-xs text-ink/60">
                  <span className="flex items-center gap-0.5">
                    <Star className="h-3 w-3 fill-amber-400 text-amber-400" /> {a.rating}
                  </span>
                  <span>{a.jobs} jobs</span>
                  <span className="flex items-center gap-0.5">
                    <MapPin className="h-3 w-3" /> {a.area}
                  </span>
                </div>
                <p className="mt-1 text-sm font-bold">From {formatNaira(a.priceFrom)}</p>
              </div>
            </div>
            {requested === a.id ? (
              <div className="mt-3 flex items-center justify-center gap-2 rounded-xl bg-success-light py-2.5 text-sm font-semibold text-success">
                <CheckCircle2 className="h-4 w-4" /> Request sent
              </div>
            ) : (
              <Button
                fullWidth
                size="sm"
                variant="accent"
                className="mt-3"
                onClick={() => setRequested(a.id)}
              >
                Request service
              </Button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
