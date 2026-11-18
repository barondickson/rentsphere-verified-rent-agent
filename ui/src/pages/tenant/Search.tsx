import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Filter, Search as SearchIcon, SlidersHorizontal } from 'lucide-react';
import { PropertyCard } from '../../components/ui/PropertyCard';
import { PROPERTIES, type PropertyType } from '../../data/mock';

const types: { id: PropertyType | 'all'; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'apartment', label: 'Apartment' },
  { id: 'shortlet', label: 'Short-let' },
  { id: 'hotel', label: 'Hotel' },
  { id: 'house', label: 'House' },
];

export function SearchPage() {
  const [params] = useSearchParams();
  const initialType = (params.get('type') as PropertyType | null) ?? 'all';
  const [query, setQuery] = useState('');
  const [verifiedOnly, setVerifiedOnly] = useState(true);
  const [type, setType] = useState<PropertyType | 'all'>(
    types.some((t) => t.id === initialType) ? initialType : 'all',
  );
  const [area, setArea] = useState('all');

  const results = useMemo(() => {
    return PROPERTIES.filter((p) => {
      if (verifiedOnly && !p.verified) return false;
      if (type !== 'all' && p.type !== type) return false;
      if (area !== 'all' && p.area !== area) return false;
      if (query) {
        const q = query.toLowerCase();
        return (
          p.title.toLowerCase().includes(q) ||
          p.location.toLowerCase().includes(q) ||
          p.area.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [query, verifiedOnly, type, area]);

  return (
    <div className="animate-fade-in pb-4">
      <header className="sticky top-0 z-20 border-b border-ink/10 bg-card/95 px-4 pb-3 pt-8 backdrop-blur md:px-8 md:pt-10 lg:px-10">
        <h1 className="mb-3 text-lg font-bold">Search</h1>
        <div className="relative">
          <SearchIcon className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/40" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Lekki, VI, Ikeja, Yaba…"
            className="w-full rounded-xl border border-ink/15 bg-surface py-2.5 pl-10 pr-4 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/20"
          />
        </div>

        <div className="mt-3 flex items-center justify-between">
          <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold">
            <button
              type="button"
              role="switch"
              aria-checked={verifiedOnly}
              onClick={() => setVerifiedOnly(!verifiedOnly)}
              className={`relative h-6 w-11 rounded-full transition ${verifiedOnly ? 'bg-success' : 'bg-primary/20'}`}
            >
              <span
                className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-card shadow transition ${
                  verifiedOnly ? 'translate-x-5' : ''
                }`}
              />
            </button>
            Verified only
          </label>
          <span className="flex items-center gap-1 text-xs text-ink/50">
            <SlidersHorizontal className="h-3.5 w-3.5" /> Filters
          </span>
        </div>

        <div className="mt-3 flex gap-2 overflow-x-auto scrollbar-hide">
          {types.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setType(t.id)}
              className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                type === t.id ? 'bg-primary text-white' : 'bg-surface text-ink/70'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="mt-2 flex gap-2 overflow-x-auto scrollbar-hide">
          {['all', 'Lekki', 'VI', 'Ikeja', 'Yaba'].map((a) => (
            <button
              key={a}
              type="button"
              onClick={() => setArea(a)}
              className={`shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-medium ${
                area === a ? 'bg-accent/15 text-accent' : 'text-ink/50'
              }`}
            >
              {a === 'all' ? 'All areas' : a}
            </button>
          ))}
        </div>
      </header>

      <div className="px-4 pt-4 md:px-8 lg:px-10">
        <p className="mb-3 flex items-center gap-1 text-xs text-ink/50">
          <Filter className="h-3 w-3" />
          {results.length} result{results.length !== 1 ? 's' : ''}
        </p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {results.map((p) => (
            <PropertyCard key={p.id} property={p} />
          ))}
          {results.length === 0 && (
            <div className="rounded-2xl bg-card p-8 text-center text-sm text-ink/50 shadow-sm">
              No listings match your filters.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
