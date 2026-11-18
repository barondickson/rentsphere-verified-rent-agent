import { Link } from 'react-router-dom';
import { MapPin, Star } from 'lucide-react';
import { Badge } from './Badge';
import { priceLabel, type Property } from '../../data/mock';

export function PropertyCard({ property, compact }: { property: Property; compact?: boolean }) {
  return (
    <Link
      to={`/market/property/${property.id}`}
      className={`group block overflow-hidden rounded-2xl bg-card shadow-sm ring-1 ring-ink/10 transition hover:-translate-y-0.5 hover:shadow-md ${compact ? 'min-w-[260px] md:min-w-0' : ''}`}
    >
      <div className="relative aspect-[4/3] overflow-hidden">
        <img
          src={property.image}
          alt={property.title}
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
          loading="lazy"
        />
        <div className="absolute left-2 top-2 flex flex-wrap gap-1">
          {property.verified && <Badge kind="verified" pulse />}
          {property.featured && <Badge kind="featured" />}
          {property.isNew && <Badge kind="new" />}
        </div>
      </div>
      <div className="space-y-1 p-3">
        <div className="flex items-start justify-between gap-2">
          <h3 className="line-clamp-1 text-sm font-semibold text-ink">{property.title}</h3>
          <span className="flex shrink-0 items-center gap-0.5 text-xs font-medium">
            <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
            {property.rating}
          </span>
        </div>
        <p className="flex items-center gap-1 text-xs text-ink/60">
          <MapPin className="h-3 w-3" />
          {property.location}
        </p>
        <p className="pt-1 text-sm font-bold text-ink">
          {priceLabel(property)}
        </p>
      </div>
    </Link>
  );
}
