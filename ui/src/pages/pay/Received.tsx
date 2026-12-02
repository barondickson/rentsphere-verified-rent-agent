import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ExternalLink, Loader2 } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { listReceived, type ReceivedPayments } from '../../lib/concordiumPay';
import { DEFAULT_LANDLORD } from '../../lib/rentDue';

const ccd = (micro: string) => (Number(micro) / 1_000_000).toLocaleString(undefined, { maximumFractionDigits: 6 });
const short = (a: string) => `${a.slice(0, 6)}…${a.slice(-6)}`;

export function Received() {
  const [params, setParams] = useSearchParams();
  const account = params.get('account') ?? DEFAULT_LANDLORD;
  const [draft, setDraft] = useState(account);
  const [data, setData] = useState<ReceivedPayments>();
  const [error, setError] = useState<string>();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let live = true;
    setLoading(true); setError(undefined); setData(undefined);
    listReceived(account).then((d) => { if (live) setData(d); }).catch((e: Error) => { if (live) setError(e.message); }).finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, [account]);

  return (
    <div className="min-h-screen bg-surface px-4 py-8 text-ink">
      <div className="mx-auto flex max-w-xl flex-col gap-5">
        <header>
          <p className="text-xs font-semibold uppercase tracking-wider text-accent">RentSphere · Concordium testnet</p>
          <h1 className="mt-1 text-2xl font-bold">Payments received</h1>
          <p className="mt-1 text-sm text-ink/60">
            Finalized rent payments to a landlord testnet account, read from public chain data. No login. Only transfers that carry a RentSphere rent memo are listed, so other transfers to the account are left out.
          </p>
        </header>

        <section className="rounded-2xl bg-card p-5 shadow-sm ring-1 ring-ink/10">
          <label className="text-sm">Landlord account (testnet address)
            <input className="mt-1 w-full rounded-lg border border-ink/20 bg-surface px-3 py-2 font-mono text-xs" value={draft} onChange={(e) => setDraft(e.target.value)} />
          </label>
          <Button className="mt-3" variant="secondary" disabled={loading || !draft.trim()} onClick={() => setParams({ account: draft.trim() })}>Show payments</Button>
        </section>

        {loading && <p className="flex items-center gap-2 text-sm text-ink/70"><Loader2 className="h-4 w-4 animate-spin" /> Reading payments from Concordium testnet…</p>}
        {error && <p className="rounded-xl bg-danger-light p-3 text-sm text-danger">{error}</p>}

        {data && (
          <section className="rounded-2xl bg-card p-5 shadow-sm ring-1 ring-ink/10">
            <h2 className="font-bold">{data.payments.length} rent payment{data.payments.length === 1 ? '' : 's'} · {ccd(data.totalMicroCcd)} CCD</h2>
            <p className="mt-1 font-mono text-xs text-ink/60 break-all">{data.landlord}</p>
            {data.payments.length === 0 && <p className="mt-3 text-sm text-ink/60">No finalized RentSphere rent payments found among the latest {data.scanned} incoming transfers.</p>}
            <ul className="mt-2 divide-y divide-ink/10">
              {data.payments.map((p) => (
                <li key={p.txHash} className="py-3 text-sm" data-testid="payment-row">
                  <div className="flex justify-between gap-3">
                    <span className="font-semibold">{ccd(p.amount)} CCD</span>
                    <span className="text-ink/60">{new Date(p.paidAt).toLocaleString()}</span>
                  </div>
                  <p className="mt-1 text-ink/70">From <span className="font-mono">{short(p.payer)}</span> · {p.flat} · {p.period}</p>
                  <p className="mt-1 break-all text-xs text-ink/60">Memo: {p.memo}</p>
                  <a className="mt-1 inline-flex items-center gap-1 font-mono text-xs font-semibold text-accent underline" href={p.explorerUrl} target="_blank" rel="noreferrer">
                    {short(p.txHash)} on CCDExplorer <ExternalLink className="h-3 w-3" />
                  </a>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-ink/50">Shows the latest {data.scanned} incoming transfers at most. Data refreshes about every 20 seconds.</p>
          </section>
        )}

        <footer className="text-xs text-ink/50">
          <Link className="underline" to="/pay">Pay rent</Link> · <Link className="underline" to="/pay/request">Create a rent due link</Link>
        </footer>
      </div>
    </div>
  );
}
