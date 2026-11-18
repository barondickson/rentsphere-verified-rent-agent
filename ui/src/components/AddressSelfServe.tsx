import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  FileUp,
  MapPin,
  ShieldCheck,
  X,
} from 'lucide-react';
import { Button } from './ui/Button';
import { Badge } from './ui/Badge';
import {
  ADDRESS_RECONFIRM_DAYS,
  AUTO_NUDGE_BANNER,
  NUDGE_CHANNELS,
  PROOF_LABELS,
  addressConfirmLabel,
  confirmWithProof,
  getProfileAddress,
  isAutoNudgeDue,
  upgradeToTier2,
  type AddressProofKind,
  type ProfileAddressState,
} from '../lib/addressSelfServe';

interface Props {
  accountKey: string;
  name: string;
  hid: string;
  /** Compact card for landlord sidebar-style layouts */
  compact?: boolean;
}

type PanelMode = 'confirm' | 'update' | 'upgrade' | null;

export function AddressSelfServe({ accountKey, name, hid, compact }: Props) {
  const [profile, setProfile] = useState<ProfileAddressState>(() =>
    getProfileAddress(accountKey, name, hid),
  );
  const [panel, setPanel] = useState<PanelMode>(null);
  const [addrDraft, setAddrDraft] = useState('');
  const [proofKind, setProofKind] = useState<AddressProofKind>('utility_bill');
  const [proofFileName, setProofFileName] = useState<string | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setProfile(getProfileAddress(accountKey, name, hid));
  }, [accountKey, name, hid]);

  useEffect(() => {
    if (!flash) return;
    const t = window.setTimeout(() => setFlash(null), 4000);
    return () => window.clearTimeout(t);
  }, [flash]);

  const isTier2 = profile.tier === 2;
  const status = isTier2 ? addressConfirmLabel(profile.addressVerifiedAt) : null;
  const showAutoNudge = isTier2 && isAutoNudgeDue(profile) && !!profile.autoNudgedAt;

  function openPanel(mode: PanelMode) {
    setError(null);
    setProofKind('utility_bill');
    setProofFileName(null);
    setAddrDraft(profile.residentialAddress || '');
    setPanel(mode);
  }

  function closePanel() {
    setPanel(null);
    setError(null);
    setProofFileName(null);
  }

  function onFakeFile(files: FileList | null) {
    const f = files?.[0];
    if (!f) return;
    setProofFileName(f.name);
    setError(null);
  }

  function submit() {
    if (panel === 'upgrade') {
      if (!addrDraft.trim()) {
        setError('Enter a residential address to upgrade to Tier 2');
        return;
      }
      if (!proofFileName) {
        setError('Attach a proof document (utility bill, bank statement, or other)');
        return;
      }
      const upgraded = upgradeToTier2(profile, addrDraft.trim());
      const next = confirmWithProof(upgraded, {
        address: addrDraft.trim(),
        proofKind,
        proofFileName,
      });
      setProfile(next);
      setFlash(`Upgraded to Tier 2 · address verified · proof: ${proofFileName}`);
      closePanel();
      return;
    }

    if (!proofFileName) {
      setError('Attach a proof document (utility bill, bank statement, or other)');
      return;
    }
    if (panel === 'update' && !addrDraft.trim()) {
      setError('Enter a residential address');
      return;
    }

    const next = confirmWithProof(profile, {
      address: panel === 'update' ? addrDraft.trim() : undefined,
      proofKind,
      proofFileName,
    });
    setProfile(next);
    setFlash(
      panel === 'confirm'
        ? `Address confirmed · ${PROOF_LABELS[proofKind]} attached · ${ADDRESS_RECONFIRM_DAYS}-day window reset`
        : `Address updated & verified · proof: ${proofFileName}`,
    );
    closePanel();
  }

  return (
    <div
      className={`rounded-2xl bg-card shadow-sm ring-1 ring-ink/10 ${compact ? 'p-4' : 'p-4'}`}
    >
      <div className="mb-3 flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          <MapPin className="h-4 w-4 text-ink" />
          <div>
            <h3 className="text-sm font-bold text-ink">Residential address</h3>
            <p className="text-[11px] text-ink/45">
              Person-owned HID · Tier {profile.tier}
              {isTier2 ? ` · reconfirm every ${ADDRESS_RECONFIRM_DAYS} days` : ' · name + HID only'}
            </p>
          </div>
        </div>
        <span
          className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
            isTier2 ? 'bg-success-light text-success' : 'bg-surface text-ink/60'
          }`}
        >
          Tier {profile.tier}
        </span>
      </div>

      {flash && (
        <div className="mb-3 flex items-start gap-2 rounded-xl bg-success-light px-3 py-2 text-xs font-medium text-success">
          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>{flash}</span>
        </div>
      )}

      {!isTier2 ? (
        <div className="space-y-3">
          <p className="text-sm text-ink/60">
            Tier 1 profile: name + Housing ID only. Upgrade to Tier 2 to add a verified residential
            address with proof (NEPA/light bill, bank statement, or other).
          </p>
          <Button size="sm" variant="secondary" onClick={() => openPanel('upgrade')}>
            <ShieldCheck className="h-3.5 w-3.5" />
            Upgrade to Tier 2
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {showAutoNudge && (
            <div className="rounded-xl border border-accent/30 bg-accent-light/50 px-3 py-3">
              <p className="text-xs font-bold text-accent">{AUTO_NUDGE_BANNER}</p>
              <p className="mt-1 text-[11px] text-ink/55">
                Channels: {NUDGE_CHANNELS.join(' / ')} · System auto-nudged{' '}
                {profile.autoNudgedAt} (not an officer click). Confirm here to reset the 90-day
                window.
              </p>
            </div>
          )}
          <div className="rounded-xl bg-surface px-3 py-3">
            <p className="text-sm font-medium text-ink">{profile.residentialAddress || '—'}</p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {status === 'Verified' ? (
                <Badge kind="verified" label="Verified" pulse />
              ) : (
                <span className="inline-flex items-center rounded-full bg-accent-light px-2 py-0.5 text-xs font-semibold text-accent">
                  Needs reconfirm
                </span>
              )}
              {showAutoNudge && (
                <span className="inline-flex items-center rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold text-white">
                  Auto-nudged
                </span>
              )}
              <span className="text-[11px] text-ink/45">
                {profile.addressVerifiedAt
                  ? `Last confirmed ${profile.addressVerifiedAt}`
                  : 'Never confirmed'}
                {profile.addressProof
                  ? ` · Proof: ${profile.addressProof.fileName}`
                  : ' · No proof on file'}
              </span>
            </div>
          </div>
          <p className="text-[11px] text-ink/45">
            Self-serve here — system auto-nudges at 90 days; you confirm here. Gov is view-only.
            Mock upload only (no backend).
          </p>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={() => openPanel('confirm')}>
              <CheckCircle2 className="h-3.5 w-3.5" />
              Confirm address
            </Button>
            <Button size="sm" variant="secondary" onClick={() => openPanel('update')}>
              Update address
            </Button>
          </div>
        </div>
      )}

      {panel && (
        <div className="mt-4 rounded-xl border border-ink/10 bg-surface p-4">
          <div className="mb-3 flex items-start justify-between gap-2">
            <div>
              <p className="text-sm font-bold text-ink">
                {panel === 'confirm'
                  ? 'Confirm residential address'
                  : panel === 'update'
                    ? 'Update residential address'
                    : 'Upgrade to Tier 2'}
              </p>
              <p className="mt-0.5 font-mono text-[11px] text-ink/45">{hid}</p>
              <p className="mt-1 text-[11px] text-ink/50">
                Attach proof: utility bill (NEPA/light), bank statement, or other verification doc
                (fake success + localStorage).
              </p>
            </div>
            <button
              type="button"
              onClick={closePanel}
              className="rounded-lg p-1.5 text-ink/40 hover:bg-ink/5"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-semibold text-ink/50 sm:col-span-2">
              Residential address
              <input
                value={addrDraft}
                onChange={(e) => setAddrDraft(e.target.value)}
                disabled={panel === 'confirm'}
                className="mt-1.5 w-full rounded-xl border border-ink/15 bg-card px-3 py-2.5 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/20 disabled:bg-surface disabled:text-ink/70"
                placeholder="e.g. 14 Admiralty Way, Lekki Phase 1"
              />
            </label>
            <label className="text-xs font-semibold text-ink/50">
              Proof document type
              <select
                value={proofKind}
                onChange={(e) => setProofKind(e.target.value as AddressProofKind)}
                className="mt-1.5 block w-full rounded-xl border border-ink/15 bg-card px-3 py-2.5 text-sm"
              >
                {(Object.keys(PROOF_LABELS) as AddressProofKind[]).map((k) => (
                  <option key={k} value={k}>
                    {PROOF_LABELS[k]}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-xs font-semibold text-ink/50">
              Attach proof (mock)
              <div className="mt-1.5 flex items-center gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-dashed border-ink/20 bg-card px-3 py-2.5 text-xs font-semibold text-ink/70 hover:border-accent hover:text-accent">
                  <FileUp className="h-3.5 w-3.5" />
                  Choose file
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png,.webp,image/*,application/pdf"
                    className="hidden"
                    onChange={(e) => onFakeFile(e.target.files)}
                  />
                </label>
                <span className="truncate text-xs text-ink/50">
                  {proofFileName ?? 'No file selected'}
                </span>
              </div>
            </label>
          </div>

          {error && <p className="mt-3 text-xs font-medium text-danger">{error}</p>}

          <div className="mt-4 flex flex-wrap gap-2">
            <Button size="sm" onClick={submit}>
              <CheckCircle2 className="h-3.5 w-3.5" />
              {panel === 'confirm'
                ? 'Confirm with proof'
                : panel === 'update'
                  ? 'Save & verify with proof'
                  : 'Upgrade & verify'}
            </Button>
            <Button size="sm" variant="ghost" onClick={closePanel}>
              Cancel
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
