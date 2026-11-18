import { useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  FileText,
  Landmark,
  Shield,
  Smartphone,
  Wallet,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { USER, formatNaira, getProperty, getPropertyHidVerify, priceLabel } from '../../data/mock';
import { HID_OWNER_COPY, type HidVerifyMode } from '../../lib/hid';

type Phase = 'summary' | 'verify' | 'payment' | 'confirm';

function stepLabel(phase: Phase, mode: HidVerifyMode, isVisit: boolean): string {
  const flow = isVisit ? 'Schedule Visit' : 'Booking';
  if (mode === 'off') {
    const n = phase === 'summary' ? '1/3' : phase === 'payment' ? '2/3' : '3/3';
    return `${flow} · ${n}`;
  }
  const n =
    phase === 'summary' ? '1/4' : phase === 'verify' ? '2/4' : phase === 'payment' ? '3/4' : '4/4';
  return `${flow} · ${n}`;
}

export function Booking() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const isVisit = params.get('mode') === 'visit';
  const navigate = useNavigate();
  const property = getProperty(id ?? '');
  const [phase, setPhase] = useState<Phase>('summary');
  const [payMethod, setPayMethod] = useState<'card' | 'transfer' | 'wallet'>('card');
  const [nights] = useState(3);
  const [hidShared, setHidShared] = useState(false);
  const [skippedHid, setSkippedHid] = useState(false);

  if (!property) {
    return (
      <div className="p-8 text-center">
        <p>Property not found</p>
        <Link to="/market" className="text-accent">
          Home
        </Link>
      </div>
    );
  }

  const hidMode = getPropertyHidVerify(property);
  const isHotel = property.type === 'hotel';

  const amount =
    property.priceUnit === 'night'
      ? property.price * nights
      : property.priceUnit === 'year'
        ? property.price
        : property.price;

  const receiptId = `RS-RCP-${Date.now().toString().slice(-8)}`;
  const showLinkedHid = hidShared || hidMode === 'required';

  const continueFromSummary = () => {
    if (hidMode === 'off') {
      setPhase('payment');
      return;
    }
    setPhase('verify');
  };

  const goBack = () => {
    if (phase === 'summary') {
      navigate(-1);
      return;
    }
    if (phase === 'payment') {
      setPhase(hidMode === 'off' ? 'summary' : 'verify');
      return;
    }
    if (phase === 'verify') {
      setPhase('summary');
      return;
    }
    setPhase('summary');
  };

  return (
    <div className="mx-auto flex min-h-[70dvh] w-full max-w-lg flex-col animate-fade-in">
      <header className="flex items-center gap-3 bg-primary px-4 pb-4 pt-8 text-white md:rounded-b-none">
        <button type="button" onClick={goBack}>
          <ArrowLeft className="h-5 w-5" />
        </button>
        <div>
          <p className="text-xs text-white/60">{stepLabel(phase, hidMode, isVisit)}</p>
          <h1 className="font-bold">
            {phase === 'summary' && 'Summary'}
            {phase === 'verify' && (hidMode === 'optional' ? 'Share HID?' : 'Housing ID Check')}
            {phase === 'payment' && 'Payment'}
            {phase === 'confirm' && 'Confirmed'}
          </h1>
        </div>
      </header>

      <div className="flex-1 px-4 py-5">
        {phase === 'summary' && (
          <div className="space-y-4">
            <div className="overflow-hidden rounded-2xl bg-card shadow-sm ring-1 ring-ink/10">
              <img src={property.image} alt="" className="h-32 w-full object-cover" />
              <div className="p-4">
                <div className="mb-1">{property.verified && <Badge kind="verified" pulse />}</div>
                <h2 className="font-bold">{property.title}</h2>
                <p className="text-sm text-ink/60">{property.location}</p>
                <p className="mt-2 text-lg font-extrabold">{priceLabel(property)}</p>
              </div>
            </div>
            <div className="rounded-2xl bg-card p-4 text-sm shadow-sm ring-1 ring-ink/10">
              {property.priceUnit === 'night' ? (
                <>
                  <div className="flex justify-between py-1.5">
                    <span className="text-ink/60">Check-in</span>
                    <span className="font-medium">5 Oct 2026</span>
                  </div>
                  <div className="flex justify-between py-1.5">
                    <span className="text-ink/60">Check-out</span>
                    <span className="font-medium">8 Oct 2026</span>
                  </div>
                  <div className="flex justify-between py-1.5">
                    <span className="text-ink/60">Nights</span>
                    <span className="font-medium">{nights}</span>
                  </div>
                </>
              ) : (
                <div className="flex justify-between py-1.5">
                  <span className="text-ink/60">Lease term</span>
                  <span className="font-medium">12 months</span>
                </div>
              )}
              <div className="mt-2 flex justify-between border-t border-ink/10 pt-3 font-bold">
                <span>Total</span>
                <span className="text-accent">{formatNaira(amount)}</span>
              </div>
            </div>
            {isHotel && hidMode === 'off' && (
              <p className="text-xs text-ink/50">{HID_OWNER_COPY}</p>
            )}
            {!isHotel && hidMode === 'optional' && (
              <p className="text-xs text-ink/50">
                Sharing HID builds trust with landlords. You can skip if this listing does not require it.
              </p>
            )}
            <Button fullWidth size="lg" variant="accent" onClick={continueFromSummary}>
              Continue
            </Button>
          </div>
        )}

        {phase === 'verify' && hidMode === 'optional' && (
          <div className="space-y-4">
            <div className="rounded-2xl bg-card p-5 text-center shadow-sm ring-1 ring-ink/10">
              <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-primary/5">
                <Shield className="h-8 w-8 text-ink" />
              </div>
              <h2 className="text-lg font-bold">Share your Housing ID?</h2>
              <p className="mt-1 text-sm text-ink/60">{HID_OWNER_COPY}</p>
            </div>
            <div className="space-y-2 rounded-2xl bg-card p-4 shadow-sm ring-1 ring-ink/10 text-sm">
              <div className="flex justify-between">
                <span className="text-ink/60">Your HID</span>
                <span className="font-mono font-medium">{USER.hid}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-ink/60">Rental Score</span>
                <span className="font-bold text-success">{USER.rentalScore}</span>
              </div>
            </div>
            <Button
              fullWidth
              size="lg"
              variant="success"
              onClick={() => {
                setHidShared(true);
                setSkippedHid(false);
                setPhase('payment');
              }}
            >
              Share HID
            </Button>
            <Button
              fullWidth
              variant="secondary"
              onClick={() => {
                setHidShared(false);
                setSkippedHid(true);
                setPhase('payment');
              }}
            >
              Skip for now
            </Button>
          </div>
        )}

        {phase === 'verify' && hidMode === 'required' && (
          <div className="space-y-4">
            <div className="rounded-2xl bg-card p-5 text-center shadow-sm ring-1 ring-ink/10">
              <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-success-light pulse-verified">
                <Shield className="h-8 w-8 text-success" />
              </div>
              <h2 className="text-lg font-bold">HID Check Passed</h2>
              <p className="mt-1 text-sm text-ink/60">
                {isHotel
                  ? 'This hotel requires HID verification for booking'
                  : 'This landlord requests HID before accept'}
              </p>
            </div>
            <div className="space-y-2 rounded-2xl bg-card p-4 shadow-sm ring-1 ring-ink/10">
              <div className="flex justify-between text-sm">
                <span className="text-ink/60">Name</span>
                <span className="font-medium">{USER.name}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-ink/60">Housing ID</span>
                <span className="font-mono font-medium">{USER.hid}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-ink/60">Rental Score</span>
                <span className="font-bold text-success">{USER.rentalScore}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-ink/60">Status</span>
                <span className="flex items-center gap-1 font-semibold text-success">
                  <CheckCircle2 className="h-4 w-4" /> Approved
                </span>
              </div>
            </div>
            <Button
              fullWidth
              size="lg"
              variant="success"
              onClick={() => {
                setHidShared(true);
                setPhase('payment');
              }}
            >
              Proceed to Payment
            </Button>
          </div>
        )}

        {phase === 'payment' && (
          <div className="space-y-4">
            <div className="rounded-2xl bg-accent-light p-4 text-center">
              <p className="text-xs font-semibold text-accent">Amount due</p>
              <p className="text-3xl font-extrabold text-ink">{formatNaira(amount)}</p>
            </div>
            {skippedHid && (
              <p className="rounded-xl bg-surface px-3 py-2 text-xs text-ink/60">
                Booking without sharing HID. You can share later from your profile.
              </p>
            )}
            <p className="text-xs font-semibold uppercase tracking-wider text-ink/40">Payment method</p>
            {(
              [
                { id: 'card' as const, label: 'Card', icon: CreditCard, desc: 'Visa / Mastercard / Verve' },
                { id: 'transfer' as const, label: 'Bank Transfer', icon: Landmark, desc: 'Instant Naira transfer' },
                { id: 'wallet' as const, label: 'Wallet', icon: Wallet, desc: 'RentSphere Wallet' },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setPayMethod(m.id)}
                className={`flex w-full items-center gap-3 rounded-2xl border-2 bg-card p-4 text-left transition ${
                  payMethod === m.id ? 'border-accent' : 'border-transparent ring-1 ring-ink/10'
                }`}
              >
                <div className="rounded-xl bg-surface p-2">
                  <m.icon className="h-5 w-5 text-ink" />
                </div>
                <div className="flex-1">
                  <p className="font-semibold text-sm">{m.label}</p>
                  <p className="text-xs text-ink/50">{m.desc}</p>
                </div>
                {payMethod === m.id && <CheckCircle2 className="h-5 w-5 text-accent" />}
              </button>
            ))}
            {payMethod === 'card' && (
              <div className="space-y-2 rounded-2xl bg-card p-4 ring-1 ring-ink/10">
                <input
                  placeholder="Card number"
                  className="w-full rounded-xl border border-ink/15 px-3 py-2.5 text-sm"
                  defaultValue="5399 •••• •••• 4242"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    placeholder="MM/YY"
                    className="rounded-xl border border-ink/15 px-3 py-2.5 text-sm"
                    defaultValue="12/28"
                  />
                  <input
                    placeholder="CVV"
                    className="rounded-xl border border-ink/15 px-3 py-2.5 text-sm"
                    defaultValue="•••"
                  />
                </div>
              </div>
            )}
            <Button fullWidth size="lg" variant="accent" onClick={() => setPhase('confirm')}>
              Pay {formatNaira(amount)}
            </Button>
          </div>
        )}

        {phase === 'confirm' && (
          <div className="space-y-4 text-center">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-success-light pulse-verified">
              <CheckCircle2 className="h-12 w-12 text-success" />
            </div>
            <h2 className="text-xl font-bold">Booking Confirmed!</h2>
            <p className="text-sm text-ink/60">
              {showLinkedHid
                ? 'Receipt and digital contract linked to your Housing ID.'
                : isHotel
                  ? 'Hotel stay confirmed. HID was not required for this booking.'
                  : 'Booking confirmed. HID stays on your account until you choose to share.'}
            </p>
            <div className="rounded-2xl bg-card p-4 text-left shadow-sm ring-1 ring-ink/10">
              <div className="mb-3 flex items-center gap-2 text-sm font-semibold">
                <FileText className="h-4 w-4 text-ink" /> Receipt
              </div>
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-ink/60">Receipt ID</span>
                  <span className="font-mono text-xs">{receiptId}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink/60">Amount</span>
                  <span className="font-bold">{formatNaira(amount)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ink/60">Method</span>
                  <span className="capitalize">{payMethod}</span>
                </div>
                {showLinkedHid && (
                  <div className="flex justify-between">
                    <span className="text-ink/60">Linked HID</span>
                    <span className="font-mono text-xs">{USER.hid}</span>
                  </div>
                )}
              </div>
              {showLinkedHid ? (
                <div className="mt-3 flex items-center gap-2 rounded-xl bg-success-light px-3 py-2 text-xs text-success">
                  <Smartphone className="h-3.5 w-3.5" />
                  Contract stored on Housing ID profile
                </div>
              ) : (
                <div className="mt-3 flex items-center gap-2 rounded-xl bg-surface px-3 py-2 text-xs text-ink/60">
                  <Smartphone className="h-3.5 w-3.5" />
                  HID stays private on your profile
                </div>
              )}
            </div>
            <Button fullWidth size="lg" onClick={() => navigate('/market/bookings')}>
              View Bookings
            </Button>
            <Button fullWidth variant="secondary" onClick={() => navigate('/market/profile')}>
              Open Housing ID Profile
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
