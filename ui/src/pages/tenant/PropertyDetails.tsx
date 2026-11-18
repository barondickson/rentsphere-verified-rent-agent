import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bath,
  BedDouble,
  Calendar,
  CheckCircle2,
  Flag,
  MapPin,
  Share2,
  Shield,
  Star,
} from 'lucide-react';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { getProperty, getPropertyHidVerify, priceLabel } from '../../data/mock';
import { HID_MODE_LABELS, HID_OWNER_COPY } from '../../lib/hid';

export function PropertyDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const property = getProperty(id ?? '');
  const [imgIdx, setImgIdx] = useState(0);

  if (!property) {
    return (
      <div className="p-8 text-center">
        <p>Property not found</p>
        <Link to="/market/search" className="text-accent">Back to search</Link>
      </div>
    );
  }

  const maxHist = Math.max(...property.rentHistory);
  const hidMode = getPropertyHidVerify(property);
  const isHotel = property.type === 'hotel';

  return (
    <div className="animate-fade-in pb-28 md:pb-8">
      <div className="relative md:mx-auto md:max-w-6xl md:px-8 md:pt-6 lg:px-10">
        <img
          src={property.images[imgIdx] ?? property.image}
          alt={property.title}
          className="aspect-[4/3] w-full object-cover md:aspect-[21/9] md:rounded-2xl"
        />
        <div className="absolute left-3 top-6 flex gap-2 md:left-11 md:top-10">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="rounded-full bg-card/90 p-2 shadow backdrop-blur transition hover:bg-card"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
        </div>
        <div className="absolute right-3 top-6 flex gap-2 md:right-11 md:top-10">
          <button type="button" className="rounded-full bg-card/90 p-2 shadow transition hover:bg-card">
            <Share2 className="h-4 w-4" />
          </button>
          <button type="button" className="rounded-full bg-card/90 p-2 shadow text-danger transition hover:bg-card">
            <Flag className="h-4 w-4" />
          </button>
        </div>
        {property.images.length > 1 && (
          <div className="absolute bottom-3 left-0 right-0 flex justify-center gap-1.5">
            {property.images.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setImgIdx(i)}
                className={`h-1.5 rounded-full transition ${i === imgIdx ? 'w-4 bg-card' : 'w-1.5 bg-card/50'}`}
              />
            ))}
          </div>
        )}
      </div>

      <div className="mx-auto grid max-w-6xl gap-6 px-4 pt-4 md:grid-cols-5 md:px-8 md:pt-6 lg:px-10">
        <div className="space-y-4 md:col-span-3">
          <div className="flex flex-wrap gap-1.5">
            {property.verified && <Badge kind="verified" pulse />}
            {property.featured && <Badge kind="featured" />}
            {property.isNew && <Badge kind="new" />}
          </div>
          <div>
            <h1 className="text-xl font-bold leading-snug md:text-2xl">{property.title}</h1>
            <p className="mt-1 flex items-center gap-1 text-sm text-ink/60">
              <MapPin className="h-3.5 w-3.5" /> {property.location}
            </p>
            <div className="mt-2 flex items-center gap-3 text-sm">
              <span className="flex items-center gap-1 font-medium">
                <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                {property.rating} ({property.reviews})
              </span>
              <span className="flex items-center gap-1 text-ink/60">
                <BedDouble className="h-4 w-4" /> {property.beds}
              </span>
              <span className="flex items-center gap-1 text-ink/60">
                <Bath className="h-4 w-4" /> {property.baths}
              </span>
            </div>
            <p className="mt-3 text-2xl font-extrabold text-ink">{priceLabel(property)}</p>
          </div>

          <p className="text-sm leading-relaxed text-ink/70">{property.description}</p>

          <div className="flex flex-wrap gap-2">
            {property.amenities.map((a) => (
              <span key={a} className="rounded-lg bg-card px-2.5 py-1 text-xs font-medium shadow-sm ring-1 ring-ink/10">
                {a}
              </span>
            ))}
          </div>

          <div className="flex h-36 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/10 to-success/10 ring-1 ring-ink/10">
            <div className="text-center">
              <MapPin className="mx-auto h-6 w-6 text-accent" />
              <p className="mt-1 text-xs font-medium text-ink/60">Map · {property.area}, Lagos</p>
            </div>
          </div>
        </div>

        <div className="space-y-4 md:col-span-2">
          <div className="rounded-2xl bg-card p-4 shadow-sm ring-1 ring-ink/10 md:sticky md:top-4">
            <div className="mb-3 flex items-center gap-2">
              <Shield className="h-5 w-5 text-success" />
              <h3 className="font-bold">Trust Panel</h3>
            </div>
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-sm">
                <span className="text-ink/70">Ownership</span>
                <span className={`flex items-center gap-1 font-semibold ${property.ownershipVerified ? 'text-success' : 'text-amber-600'}`}>
                  <CheckCircle2 className="h-4 w-4" />
                  {property.ownershipVerified ? 'Verified' : 'Pending'}
                </span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-ink/70">Documents</span>
                <span className={`flex items-center gap-1 font-semibold ${property.documentsVerified ? 'text-success' : 'text-amber-600'}`}>
                  <CheckCircle2 className="h-4 w-4" />
                  {property.documentsVerified ? 'Verified' : 'Pending'}
                </span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-ink/70">Landlord</span>
                <span className="font-medium">{property.landlord}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-ink/70">HID at booking</span>
                <span className="font-semibold capitalize text-ink/80">{HID_MODE_LABELS[hidMode]}</span>
              </div>
            </div>
            <p className="mt-3 text-[11px] leading-relaxed text-ink/50">
              {isHotel
                ? hidMode === 'off'
                  ? 'Hotels never require HID unless this hotel turns verification on. Book freely.'
                  : hidMode === 'optional'
                    ? 'This hotel may ask for HID — you can skip.'
                    : 'This hotel requires HID share before booking.'
                : hidMode === 'required'
                  ? 'Landlord requests HID before accept.'
                  : hidMode === 'optional'
                    ? 'Sharing HID builds trust. You can skip if not required.'
                    : HID_OWNER_COPY}
            </p>
            <div className="mt-4">
              <p className="mb-2 text-xs font-semibold text-ink/50">Rent reliability (8 mo)</p>
              <div className="flex h-16 items-end gap-1.5">
                {property.rentHistory.map((v, i) => (
                  <div
                    key={i}
                    className="flex-1 rounded-t-md bg-success/80"
                    style={{ height: `${(v / maxHist) * 100}%` }}
                    title={`${v}`}
                  />
                ))}
              </div>
            </div>

            <div className="mt-4 hidden gap-2 md:flex">
              {!isHotel && (
                <Button
                  variant="secondary"
                  className="flex-1"
                  onClick={() => navigate(`/market/booking/${property.id}?mode=visit`)}
                >
                  <Calendar className="h-4 w-4" /> Schedule Visit
                </Button>
              )}
              <Button
                variant="accent"
                className="flex-1"
                onClick={() => navigate(`/market/booking/${property.id}`)}
              >
                {isHotel ? 'Book stay' : 'Book Now'}
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile sticky CTA — sits above BottomNav inside scroll shell */}
      <div className="sticky bottom-0 z-30 border-t border-ink/10 bg-card/95 px-4 py-3 backdrop-blur md:hidden">
        <div className="mx-auto flex max-w-lg gap-2">
          {!isHotel && (
            <Button
              variant="secondary"
              className="flex-1"
              onClick={() => navigate(`/market/booking/${property.id}?mode=visit`)}
            >
              <Calendar className="h-4 w-4" /> Schedule Visit
            </Button>
          )}
          <Button
            variant="accent"
            className="flex-1"
            onClick={() => navigate(`/market/booking/${property.id}`)}
          >
            {isHotel ? 'Book stay' : 'Book Now'}
          </Button>
        </div>
      </div>
    </div>
  );
}
