import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { CheckCircle2, ExternalLink, KeyRound, Loader2, ShieldCheck, Wallet } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import {
  connectWallet, createRentRequest, getPaymentTerms, health, onWalletChange, paySponsored, payWithWallet, recoverPayment, submitPaymentProof,
  EXPLORER_TX, type PaymentTerms, type RentReceipt,
} from '../../lib/concordiumPay';
import { parseRentDue } from '../../lib/rentDue';
import { NOT_A_KEY_EXPORT } from '../../lib/sponsoredPayment';

const ccd = (micro: string) => (Number(micro) / 1_000_000).toLocaleString(undefined, { maximumFractionDigits: 6 });
const nextMonth = () => { const d = new Date(); d.setUTCMonth(d.getUTCMonth() + 1); return d.toISOString().slice(0, 7); };
const short = (a: string) => `${a.slice(0, 6)}…${a.slice(-6)}`;

function Row({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex flex-col gap-0.5 border-b border-ink/10 py-2 last:border-0 sm:flex-row sm:justify-between sm:gap-4">
      <span className="text-sm text-ink/60">{label}</span>
      <span className={`text-sm font-semibold break-all sm:text-right ${mono ? 'font-mono' : ''}`}>{value}</span>
    </div>
  );
}

export function PayRent() {
  const [account, setAccount] = useState<string>();
  const [chainOk, setChainOk] = useState(true);
  const pre = parseRentDue(useLocation().search);
  const fromLink = Boolean(pre.landlord || pre.amount);
  const [landlord, setLandlord] = useState(pre.landlord ?? '');
  const [amount, setAmount] = useState(pre.amount ?? '1');
  const [flat, setFlat] = useState(pre.note ?? '3B');
  const [period, setPeriod] = useState(pre.period ?? nextMonth());
  const [req, setReq] = useState<{ requestId: string; token?: string }>();
  const [terms, setTerms] = useState<PaymentTerms>();
  const [txHash, setTxHash] = useState<string>();
  const [receipt, setReceipt] = useState<RentReceipt>();
  const [busy, setBusy] = useState<string>();
  const [error, setError] = useState<string>();
  const [api, setApi] = useState<{ ok: boolean; x402Facilitator: boolean; feePayer: string | null; receiptEmail?: boolean }>();
  const [email, setEmail] = useState('');
  const [existingHash, setExistingHash] = useState('');
  const [emailNote, setEmailNote] = useState<string>();

  useEffect(() => { void health().then(setApi); }, []);

  const run = async (label: string, fn: () => Promise<void>) => {
    setError(undefined); setEmailNote(undefined); setBusy(label);
    try { await fn(); } catch (e) { setError((e as Error).message); } finally { setBusy(undefined); }
  };

  const showReceipt = (r: RentReceipt, mail?: { sent: boolean; reason?: string }) => {
    setReceipt(r);
    if (!email.trim()) { setEmailNote(undefined); return; }
    if (mail?.sent) setEmailNote(`Receipt emailed to ${email.trim()}.`);
    else setEmailNote(mail?.reason ?? 'The receipt is on this page, but it could not be emailed.');
  };

  const verifyExisting = () => run('Checking the payment on Concordium testnet…', async () => {
    const r = await recoverPayment(existingHash, email);
    showReceipt(r.receipt, r.email);
  });

  const connect = () => run('Connecting wallet…', async () => {
    const w = await connectWallet();
    setAccount(w.account); setChainOk(w.chainOk);
    onWalletChange((a) => { setAccount(a); setReq(undefined); setTerms(undefined); setTxHash(undefined); setReceipt(undefined); });
  });

  const create = () => run('Asking the Rent Agent for payment terms…', async () => {
    if (!account) throw new Error('Connect your wallet first.');
    const r = await createRentRequest({ tenant: account, landlord: landlord.trim(), ccd: Number(amount), flat: flat.trim(), period });
    setReq(r);
    const t = await getPaymentTerms(r.requestId, r.token);
    if (t.receipt) setReceipt(t.receipt); else setTerms(t.terms);
  });

  const pay = () => run('Approve the transfer in your Concordium Wallet popup…', async () => {
    if (!terms || !req || !account) return;
    const hash = await payWithWallet(terms.walletTransaction);
    setTxHash(hash);
    setBusy('Waiting for the transfer to finalize on Concordium testnet…');
    const paid = await submitPaymentProof(req.requestId, req.token, hash, account, (s) => setBusy(`Waiting for finalization (${s})…`), email);
    showReceipt(paid.receipt, paid.email);
  });

  const feePayer = terms?.x402Version === 2 ? terms.accepts?.[0]?.extra?.feePayer : undefined;

  /** Testnet only: the key export is read into memory, used once to sign, then dropped. Never uploaded or saved. */
  const payFeeFree = (file: File) => run('Reading your testnet key export (stays in this tab)…', async () => {
    if (!terms || !req) return;
    // Wrong file (PDF, image, ...): stop before reading it. Wallet exports are small JSON files named <address>.export.
    if (!/\.(export|json)$/i.test(file.name) || file.size > 64 * 1024) throw new Error(NOT_A_KEY_EXPORT);
    let text: string | undefined = await file.text();
    try {
      const paid = await paySponsored(req.requestId, req.token, terms, text, setBusy, email);
      showReceipt(paid.receipt, paid.email);
    } finally {
      text = undefined;
    }
  });

  const r = terms?.legacy;
  return (
    <div className="min-h-screen bg-surface px-4 py-8 text-ink">
      <div className="mx-auto flex max-w-xl flex-col gap-5">
        <header>
          <p className="text-xs font-semibold uppercase tracking-wider text-accent">RentSphere · Concordium testnet</p>
          <h1 className="mt-1 text-2xl font-bold">Pay rent</h1>
          <p className="mt-1 text-sm text-ink/60">
            The Rent Agent checks the request and its limits, you approve the transfer in your own Concordium Wallet, and the agent
            verifies it on chain and issues a receipt. The agent never holds your keys.
          </p>
        </header>

        {fromLink && (
          <p className="rounded-xl bg-success-light p-3 text-sm ring-1 ring-success/30" data-testid="rent-due-banner">
            Rent due request: the details below were filled in from your landlord's link. Check them, connect your wallet, then get payment terms.
          </p>
        )}

        <section className="rounded-2xl bg-card p-5 shadow-sm ring-1 ring-ink/10">
          <h2 className="flex items-center gap-2 font-bold"><Wallet className="h-4 w-4" /> 1. Connect wallet</h2>
          {account ? (
            <div className="mt-3 text-sm">
              <p>Connected: <span className="font-mono font-semibold">{short(account)}</span></p>
              {!chainOk && <p className="mt-2 rounded-lg bg-danger-light p-2 text-danger">Your wallet is not on Testnet. Switch the network to Testnet in the wallet, then connect again.</p>}
            </div>
          ) : (
            <Button className="mt-3" onClick={connect} disabled={!!busy}>Connect Concordium Wallet</Button>
          )}
        </section>

        <section className={`rounded-2xl bg-card p-5 shadow-sm ring-1 ring-ink/10 ${account ? '' : 'opacity-50'}`}>
          <h2 className="font-bold">2. Rent details</h2>
          <div className="mt-3 grid gap-3">
            <label className="text-sm">Landlord account (testnet address)
              <input className="mt-1 w-full rounded-lg border border-ink/20 bg-surface px-3 py-2 font-mono text-xs" value={landlord} onChange={(e) => setLandlord(e.target.value)} placeholder="e.g. 3v1J…" disabled={!account || !!terms} />
            </label>
            <div className="grid grid-cols-3 gap-3">
              <label className="text-sm">Amount (CCD)
                <input className="mt-1 w-full rounded-lg border border-ink/20 bg-surface px-3 py-2" type="number" min="0.000001" step="any" value={amount} onChange={(e) => setAmount(e.target.value)} disabled={!account || !!terms} />
              </label>
              <label className="text-sm">Flat
                <input className="mt-1 w-full rounded-lg border border-ink/20 bg-surface px-3 py-2" value={flat} onChange={(e) => setFlat(e.target.value)} disabled={!account || !!terms} />
              </label>
              <label className="text-sm">Period
                <input className="mt-1 w-full rounded-lg border border-ink/20 bg-surface px-3 py-2" type="month" value={period} onChange={(e) => setPeriod(e.target.value)} disabled={!account || !!terms} />
              </label>
            </div>
            <label className="text-sm">Email me the receipt (optional)
              <input className="mt-1 w-full rounded-lg border border-ink/20 bg-surface px-3 py-2 text-sm" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" disabled={!!receipt} />
            </label>
            <p className="text-xs text-ink/50">Used only to send this receipt after the payment is verified on chain. If email is not set up on the server, the receipt still appears on this page.</p>
            {!terms && <Button onClick={create} disabled={!account || !chainOk || !landlord || !!busy}>Get payment terms</Button>}
          </div>
        </section>

        {r && terms && (
          <section className="rounded-2xl bg-card p-5 shadow-sm ring-1 ring-ink/10">
            <h2 className="flex items-center gap-2 font-bold"><ShieldCheck className="h-4 w-4" /> 3. Payment terms (HTTP 402 from the Rent Agent)</h2>
            <div className="mt-2">
              <Row label="Amount" value={`${ccd(r.maxAmountRequired)} CCD`} />
              <Row label="Landlord" value={r.payTo} mono />
              <Row label="From (you)" value={r.extra.tenantAccount} mono />
              <Row label="Memo (binds the transfer to this request)" value={r.extra.memo} />
              <Row label="Request" value={r.extra.requestId} mono />
              <Row label="Valid until" value={new Date(r.extra.expiresAt).toLocaleString()} />
              <Row label="Network fee" value={feePayer ? `Fee-free option: paid by the Concordium x402 facilitator (${short(feePayer)})` : 'Small CCD fee, paid from your wallet'} />
            </div>
            {!receipt && feePayer && (
              <div className="mt-4 rounded-xl bg-success-light p-4 ring-1 ring-success/30">
                <p className="flex items-center gap-2 text-sm font-bold"><KeyRound className="h-4 w-4" /> Pay fee-free (testnet demo)</p>
                <p className="mt-1 text-xs text-ink/70">
                  You sign the rent transfer here as sender; the Concordium x402 facilitator co-signs as sponsor, submits it and pays the fee
                  (sponsored transaction). Concordium wallets cannot "sign without sending" yet, so for testnet only you load your own
                  wallet key export (Concordium Wallet: Accounts, Private key, Export, then Export again to save the .export file). It is read in this tab only: never uploaded, never saved.
                  Never use a mainnet key here.
                </p>
                <label className={`mt-3 inline-flex cursor-pointer items-center justify-center rounded-lg bg-success px-4 py-2 text-sm font-semibold text-white ${busy || txHash ? 'pointer-events-none opacity-50' : ''}`}>
                  Choose testnet key export and pay fee-free
                  <input type="file" accept=".export,.json" className="hidden"
                    onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) payFeeFree(f); }} disabled={!!busy || !!txHash} />
                </label>
              </div>
            )}
            {!receipt && (
              <Button className="mt-4" variant={feePayer ? 'secondary' : 'success'} fullWidth size="lg" onClick={pay} disabled={!!busy || !!txHash}>
                {feePayer ? 'Or pay with Concordium Wallet (you pay the small fee)' : 'Pay rent'}
              </Button>
            )}
            {txHash && !receipt && (
              <div className="mt-3">
                <p className="text-sm">Submitted: <a className="font-mono text-accent underline" href={`${EXPLORER_TX}${txHash}`} target="_blank" rel="noreferrer">{short(txHash)}</a></p>
                {req && account && (
                  <Button className="mt-2" variant="secondary" onClick={() => run('Checking the payment on chain…', async () => {
                    const paid = await submitPaymentProof(req.requestId, req.token, txHash, account, (s) => setBusy(`Waiting for finalization (${s})…`), email);
                    showReceipt(paid.receipt, paid.email);
                  })} disabled={!!busy}>Check this payment again</Button>
                )}
              </div>
            )}
          </section>
        )}

        {busy && <p className="flex items-center gap-2 text-sm text-ink/70"><Loader2 className="h-4 w-4 animate-spin" /> {busy}</p>}
        {error && <p className="rounded-xl bg-danger-light p-3 text-sm text-danger">{error}</p>}

        {receipt && (
          <section className="rounded-2xl bg-success-light p-5 ring-1 ring-success/30">
            <h2 className="flex items-center gap-2 font-bold text-success"><CheckCircle2 className="h-5 w-5" /> Rent paid, receipt issued</h2>
            <div className="mt-2">
              <Row label="Receipt" value={receipt.receiptId} mono />
              <Row label="Amount" value={`${ccd(receipt.amount)} CCD`} />
              <Row label="Flat / period" value={`${receipt.flat} · ${receipt.period}`} />
              <Row label="Paid at" value={new Date(receipt.paidAt).toLocaleString()} />
              <Row label="Transaction" value={receipt.txHash} mono />
              {receipt.settledBy === 'facilitator' && receipt.feePayer && <Row label="Network fee paid by (sponsor)" value={receipt.feePayer} mono />}
              <Row label="Audit entry hash" value={receipt.auditEntryHash} mono />
            </div>
            <a className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-accent underline" href={receipt.explorerUrl} target="_blank" rel="noreferrer">
              View on CCDExplorer (testnet) <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </section>
        )}

        {!receipt && (
          <section className="rounded-2xl bg-card p-5 shadow-sm ring-1 ring-ink/10">
            <h2 className="font-bold">Already paid? Get your receipt</h2>
            <p className="mt-1 text-sm text-ink/60">
              If the transfer already went through on Concordium testnet but this page did not show a receipt (for example after a reload), paste the transaction hash. No new payment is made. The agent checks the on-chain sender, landlord, amount and RentSphere memo, then issues the receipt.
            </p>
            <label className="mt-3 block text-sm">Transaction hash
              <input className="mt-1 w-full rounded-lg border border-ink/20 bg-surface px-3 py-2 font-mono text-xs" value={existingHash} onChange={(e) => setExistingHash(e.target.value)} placeholder="64-character transaction hash" disabled={!!busy} />
            </label>
            <label className="mt-3 block text-sm">Email me the receipt (optional)
              <input className="mt-1 w-full rounded-lg border border-ink/20 bg-surface px-3 py-2 text-sm" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" disabled={!!busy || !!receipt} />
            </label>
            <Button className="mt-3" variant="secondary" onClick={verifyExisting} disabled={!!busy || existingHash.trim().length < 64}>Verify this payment</Button>
          </section>
        )}

        {emailNote && <p className="text-sm text-ink/70">{emailNote}</p>}

        <footer className="text-xs text-ink/50">
          Agent API: {api ? 'online' : 'checking…'}
          {api?.x402Facilitator && api.feePayer && <> · Concordium x402 facilitator connected (fee payer {short(api.feePayer)}) </>}
          {api && <> · Receipt email {api.receiptEmail ? 'ready' : 'not set up on the server yet'}</>}
          <br /><Link className="underline" to="/pay/request">Landlord: create a rent due link</Link> · <Link className="underline" to="/pay/received">Landlord: payments received</Link>
        </footer>
      </div>
    </div>
  );
}
