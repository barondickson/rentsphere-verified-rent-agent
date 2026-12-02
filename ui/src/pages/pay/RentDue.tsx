import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Copy, Check } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { QrCode } from '../../components/QrCode';
import { DEFAULT_LANDLORD, rentDuePath, validateRentDue } from '../../lib/rentDue';

const nextMonth = () => { const d = new Date(); d.setUTCMonth(d.getUTCMonth() + 1); return d.toISOString().slice(0, 7); };
const input = 'mt-1 w-full rounded-lg border border-ink/20 bg-surface px-3 py-2';

export function RentDue() {
  const [landlord, setLandlord] = useState(DEFAULT_LANDLORD);
  const [amount, setAmount] = useState('1');
  const [note, setNote] = useState('3B');
  const [period, setPeriod] = useState(nextMonth());
  const [link, setLink] = useState<string>();
  const [error, setError] = useState<string>();
  const [copied, setCopied] = useState(false);

  const make = () => {
    const d = { landlord, amount, note, period };
    const err = validateRentDue(d);
    setError(err); setCopied(false);
    setLink(err ? undefined : `${window.location.origin}${rentDuePath(d)}`);
  };
  const copy = async () => { if (link) { await navigator.clipboard.writeText(link).catch(() => undefined); setCopied(true); } };

  return (
    <div className="min-h-screen bg-surface px-4 py-8 text-ink">
      <div className="mx-auto flex max-w-xl flex-col gap-5">
        <header>
          <p className="text-xs font-semibold uppercase tracking-wider text-accent">RentSphere · Concordium testnet</p>
          <h1 className="mt-1 text-2xl font-bold">Rent due request</h1>
          <p className="mt-1 text-sm text-ink/60">
            Landlords: enter what is due and share the link or QR code. The tenant opens it, sees the pay page already filled in, connects their own wallet and pays.
            The link only prefills the form. The Rent Agent still checks the landlord allow list, limits and the amount when the tenant asks for payment terms.
          </p>
        </header>

        <section className="rounded-2xl bg-card p-5 shadow-sm ring-1 ring-ink/10">
          <div className="grid gap-3">
            <label className="text-sm">Landlord account (testnet address)
              <input className={`${input} font-mono text-xs`} value={landlord} onChange={(e) => setLandlord(e.target.value)} />
            </label>
            <div className="grid grid-cols-3 gap-3">
              <label className="text-sm">Amount (CCD)
                <input className={input} type="number" min="0.000001" step="any" value={amount} onChange={(e) => setAmount(e.target.value)} />
              </label>
              <label className="text-sm">Flat or note
                <input className={input} maxLength={32} value={note} onChange={(e) => setNote(e.target.value)} />
              </label>
              <label className="text-sm">Month
                <input className={input} type="month" value={period} onChange={(e) => setPeriod(e.target.value)} />
              </label>
            </div>
            <p className="text-xs text-ink/50">The flat or note and the month go into the on-chain memo (<span className="font-mono">RentSphere rent &lt;note&gt; &lt;month&gt; ref &lt;request id&gt;</span>). The request id part is created when the tenant asks for payment terms.</p>
            <Button onClick={make}>Create rent due link</Button>
          </div>
          {error && <p className="mt-3 rounded-xl bg-danger-light p-3 text-sm text-danger">{error}</p>}
        </section>

        {link && (
          <section className="rounded-2xl bg-success-light p-5 ring-1 ring-success/30">
            <h2 className="font-bold text-success">Share this link</h2>
            <p className="mt-2 break-all rounded-lg bg-card p-3 font-mono text-xs" data-testid="rent-due-link">{link}</p>
            <div className="mt-3 flex flex-wrap items-center gap-4">
              <Button variant="secondary" size="sm" onClick={copy}>{copied ? <><Check className="mr-1 inline h-4 w-4" />Copied</> : <><Copy className="mr-1 inline h-4 w-4" />Copy link</>}</Button>
              <a className="text-sm font-semibold text-accent underline" href={link}>Open as the tenant</a>
            </div>
            <div className="mt-4"><QrCode text={link} /></div>
          </section>
        )}

        <footer className="text-xs text-ink/50">
          <Link className="underline" to="/pay">Pay rent</Link> · <Link className="underline" to="/pay/received">Payments received</Link>
        </footer>
      </div>
    </div>
  );
}
