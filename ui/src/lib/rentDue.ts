/** Rent-due request links: pure helpers, no network. The link only prefills the pay page; the tenant still gets terms from the Rent Agent. */
export const DEFAULT_LANDLORD = '3zkfse9WnHxyAdEgFWm4ruadpua5wuEVQAe1hXWUHm4C16WoZj';
const ADDRESS = /^[1-9A-HJ-NP-Za-km-z]{50}$/;
const NOTE = /^[\w .-]{1,32}$/;
const PERIOD = /^\d{4}-\d{2}$/;

export interface RentDue { landlord: string; amount: string; note: string; period: string }

export function validateRentDue(d: RentDue): string | undefined {
  if (!ADDRESS.test(d.landlord.trim())) return 'Landlord account must be a 50-character Concordium testnet address.';
  const n = Number(d.amount);
  if (!Number.isFinite(n) || n <= 0) return 'Amount must be a positive number of CCD.';
  if (!NOTE.test(d.note.trim())) return 'Note must be 1 to 32 simple characters (letters, numbers, space, dot, dash, underscore). It goes into the on-chain memo.';
  if (!PERIOD.test(d.period)) return 'Pick the rent month.';
  return undefined;
}

/** Path + query for /pay, e.g. /pay?landlord=...&amount=1&note=3B&period=2026-12 */
export function rentDuePath(d: RentDue): string {
  const q = new URLSearchParams({ landlord: d.landlord.trim(), amount: String(Number(d.amount)), note: d.note.trim(), period: d.period });
  return `/pay?${q.toString()}`;
}

/** Reads a prefill from query params. Returns only the fields that are present and valid-looking; anything else is ignored. */
export function parseRentDue(search: string): Partial<RentDue> {
  const q = new URLSearchParams(search);
  const out: Partial<RentDue> = {};
  const landlord = q.get('landlord')?.trim();
  if (landlord && ADDRESS.test(landlord)) out.landlord = landlord;
  const amount = q.get('amount')?.trim();
  if (amount && Number.isFinite(Number(amount)) && Number(amount) > 0) out.amount = String(Number(amount));
  const note = (q.get('note') ?? q.get('flat'))?.trim();
  if (note && NOTE.test(note)) out.note = note;
  const period = q.get('period')?.trim();
  if (period && PERIOD.test(period)) out.period = period;
  return out;
}
