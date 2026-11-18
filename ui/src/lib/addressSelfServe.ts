/** Self-serve Tier 2 residential address verification (marketplace). Persisted in localStorage. */

export type PersonTier = 1 | 2;

export type AddressProofKind = 'utility_bill' | 'bank_statement' | 'other';

export interface AddressProof {
  kind: AddressProofKind;
  fileName: string;
  attachedAt: string;
}

export interface ProfileAddressState {
  /** Account key — usually email */
  accountKey: string;
  hid: string;
  displayName: string;
  tier: PersonTier;
  residentialAddress: string;
  addressVerifiedAt: string | null;
  addressProof: AddressProof | null;
  /** ISO date when system auto-nudged for current overdue window */
  autoNudgedAt: string | null;
}

export interface LandlordPropertyRow {
  id: string;
  title: string;
  status: 'Occupied' | 'Listed' | 'Sold';
  priceLabel: string;
  /** Mock ownership linked to landlord person HID — cleared on "I sold this property" */
  ownerLinked: boolean;
}

export const ADDRESS_RECONFIRM_DAYS = 90;

export const PROOF_LABELS: Record<AddressProofKind, string> = {
  utility_bill: 'Utility bill (NEPA / light)',
  bank_statement: 'Bank / account statement',
  other: 'Other verification doc',
};

export const NUDGE_CHANNELS = ['In-app', 'Email', 'WhatsApp'] as const;

export const AUTO_NUDGE_BANNER =
  'Auto-nudge · Confirm your residential address — 90-day window expired. Attach NEPA/bank/other proof.';

const STORAGE_KEY = 'rentsphere-address-selfserve-v2';
const LEGACY_STORAGE_KEY = 'rentsphere-address-selfserve-v1';
const PROPERTIES_STORAGE_KEY = 'rentsphere-landlord-properties-v1';

export function isAddressVerified(addressVerifiedAt: string | null, now = new Date()): boolean {
  if (!addressVerifiedAt) return false;
  const verified = new Date(addressVerifiedAt);
  if (Number.isNaN(verified.getTime())) return false;
  const cutoff = new Date(now);
  cutoff.setDate(cutoff.getDate() - ADDRESS_RECONFIRM_DAYS);
  return verified >= cutoff;
}

export function addressConfirmLabel(
  addressVerifiedAt: string | null,
): 'Verified' | 'Needs reconfirm' {
  return isAddressVerified(addressVerifiedAt) ? 'Verified' : 'Needs reconfirm';
}

export function nudgeDueAt(addressVerifiedAt: string | null): string | 'immediate' {
  if (!addressVerifiedAt) return 'immediate';
  const d = new Date(addressVerifiedAt);
  if (Number.isNaN(d.getTime())) return 'immediate';
  d.setDate(d.getDate() + ADDRESS_RECONFIRM_DAYS);
  return d.toISOString().slice(0, 10);
}

export function isAutoNudgeDue(profile: Pick<ProfileAddressState, 'tier' | 'addressVerifiedAt'>): boolean {
  if (profile.tier !== 2) return false;
  return !isAddressVerified(profile.addressVerifiedAt);
}

function todayIsoDate(): string {
  return new Date().toISOString().slice(0, 10);
}

function daysAgoIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
}

interface StoreShape {
  profiles: Record<string, ProfileAddressState>;
}

function emptyStore(): StoreShape {
  return { profiles: {} };
}

function normalizeProfile(p: ProfileAddressState): ProfileAddressState {
  return {
    ...p,
    addressVerifiedAt: p.addressVerifiedAt ?? null,
    addressProof: p.addressProof ?? null,
    autoNudgedAt: p.autoNudgedAt ?? null,
    tier: p.tier === 1 || p.tier === 2 ? p.tier : 1,
  };
}

/** When Tier 2 Needs reconfirm and not yet stamped, set autoNudgedAt. */
function applyAutoNudge(profile: ProfileAddressState): ProfileAddressState {
  const p = normalizeProfile(profile);
  if (!isAutoNudgeDue(p)) {
    if (p.autoNudgedAt) return { ...p, autoNudgedAt: null };
    return p;
  }
  if (p.autoNudgedAt) return p;
  const due = nudgeDueAt(p.addressVerifiedAt);
  const today = todayIsoDate();
  const stamped = due === 'immediate' ? today : due <= today ? due : today;
  return { ...p, autoNudgedAt: stamped };
}

function readStore(): StoreShape {
  try {
    let raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      raw = localStorage.getItem(LEGACY_STORAGE_KEY);
    }
    if (!raw) return emptyStore();
    const parsed = JSON.parse(raw) as StoreShape;
    if (!parsed?.profiles || typeof parsed.profiles !== 'object') return emptyStore();
    // migrate v1 → v2 in memory; writeStore will persist under v2
    const profiles: Record<string, ProfileAddressState> = {};
    for (const [k, v] of Object.entries(parsed.profiles)) {
      profiles[k] = applyAutoNudge(normalizeProfile(v as ProfileAddressState));
    }
    return { profiles };
  } catch {
    return emptyStore();
  }
}

function writeStore(store: StoreShape) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    localStorage.removeItem(LEGACY_STORAGE_KEY);
  } catch {
    /* ignore quota / private mode */
  }
}

/** Seed defaults for known demo accounts. Tier 2 starts Needs reconfirm so the flow is visible. */
function seedForAccount(accountKey: string, name: string, hid: string): ProfileAddressState {
  const key = accountKey.trim().toLowerCase();
  const isLandlord = key.includes('landlord');
  const isTenantLike =
    key.includes('market@') ||
    key.includes('baron') ||
    (!isLandlord && !key.includes('hotel') && !key.includes('agent') && !key.includes('artisan'));

  if (isTenantLike || isLandlord) {
    const seeded: ProfileAddressState = {
      accountKey: key,
      hid,
      displayName: name,
      tier: 2,
      residentialAddress: isLandlord
        ? '22 Admiralty Way, Lekki Phase 1, Lagos'
        : '14 Admiralty Way, Lekki Phase 1, Lagos',
      // 120 days ago → Needs reconfirm under 90-day window → auto-nudge fires on load
      addressVerifiedAt: daysAgoIso(120),
      addressProof: null,
      autoNudgedAt: null,
    };
    return applyAutoNudge(seeded);
  }

  // Hotel / agent / artisan demo accounts start Tier 1 (name + HID only)
  return {
    accountKey: key,
    hid,
    displayName: name,
    tier: 1,
    residentialAddress: '',
    addressVerifiedAt: null,
    addressProof: null,
    autoNudgedAt: null,
  };
}

export function getProfileAddress(
  accountKey: string,
  name: string,
  hid: string,
): ProfileAddressState {
  const key = accountKey.trim().toLowerCase() || 'guest';
  const store = readStore();
  const existing = store.profiles[key];
  if (existing) {
    const next = applyAutoNudge({
      ...existing,
      accountKey: key,
      displayName: name || existing.displayName,
      hid: hid || existing.hid,
    });
    if (JSON.stringify(next) !== JSON.stringify(existing)) {
      store.profiles[key] = next;
      writeStore(store);
    }
    return next;
  }
  const seeded = seedForAccount(key, name, hid);
  store.profiles[key] = seeded;
  writeStore(store);
  return seeded;
}

export function saveProfileAddress(state: ProfileAddressState): ProfileAddressState {
  const key = state.accountKey.trim().toLowerCase() || 'guest';
  const next = applyAutoNudge({ ...state, accountKey: key });
  const store = readStore();
  store.profiles[key] = next;
  writeStore(store);
  return next;
}

export function upgradeToTier2(state: ProfileAddressState, address: string): ProfileAddressState {
  return saveProfileAddress({
    ...state,
    tier: 2,
    residentialAddress: address.trim(),
    addressVerifiedAt: null,
    addressProof: null,
    autoNudgedAt: null,
  });
}

export function confirmWithProof(
  state: ProfileAddressState,
  input: {
    address?: string;
    proofKind: AddressProofKind;
    proofFileName: string;
  },
): ProfileAddressState {
  const nextAddress = (input.address ?? state.residentialAddress).trim() || state.residentialAddress;
  // Successful confirm resets 90-day window and clears auto-nudge
  return saveProfileAddress({
    ...state,
    tier: 2,
    residentialAddress: nextAddress,
    addressVerifiedAt: todayIsoDate(),
    addressProof: {
      kind: input.proofKind,
      fileName: input.proofFileName,
      attachedAt: new Date().toISOString(),
    },
    autoNudgedAt: null,
  });
}

const DEFAULT_LANDLORD_PROPERTIES: LandlordPropertyRow[] = [
  {
    id: 'lp1',
    title: 'Lekki Phase 1 Luxury Apt',
    status: 'Occupied',
    priceLabel: '₦4,500,000/yr',
    ownerLinked: true,
  },
  {
    id: 'lp2',
    title: 'Yaba Tech Hub Studio',
    status: 'Listed',
    priceLabel: '₦1,800,000/yr',
    ownerLinked: true,
  },
  {
    id: 'lp3',
    title: 'Ikeja GRA Duplex Unit B',
    status: 'Occupied',
    priceLabel: '₦3,200,000/yr',
    ownerLinked: true,
  },
];

export function getLandlordProperties(): LandlordPropertyRow[] {
  try {
    const raw = localStorage.getItem(PROPERTIES_STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(PROPERTIES_STORAGE_KEY, JSON.stringify(DEFAULT_LANDLORD_PROPERTIES));
      return [...DEFAULT_LANDLORD_PROPERTIES];
    }
    const parsed = JSON.parse(raw) as LandlordPropertyRow[];
    if (!Array.isArray(parsed) || parsed.length === 0) return [...DEFAULT_LANDLORD_PROPERTIES];
    return parsed;
  } catch {
    return [...DEFAULT_LANDLORD_PROPERTIES];
  }
}

/** Unlink mock ownership — marks Sold; does not delete person HID. */
export function markPropertySold(propertyId: string): LandlordPropertyRow[] {
  const next = getLandlordProperties().map((p) =>
    p.id === propertyId ? { ...p, status: 'Sold' as const, ownerLinked: false } : p,
  );
  try {
    localStorage.setItem(PROPERTIES_STORAGE_KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
  return next;
}

export { STORAGE_KEY as ADDRESS_STORAGE_KEY, PROPERTIES_STORAGE_KEY };
