/** Mock NIMC lookup only — no real credentials or network calls. */

export interface NimcPerson {
  nin: string;
  firstName: string;
  middleName: string;
  lastName: string;
  fullName: string;
  dateOfBirth: string;
  gender: 'Male' | 'Female';
  phone: string;
  stateOfOrigin: string;
  lga: string;
  photoLabel: string;
}

const FIRST = [
  'Baron', 'Ada', 'Chidi', 'Fatima', 'Ibrahim', 'Ngozi', 'Tunde', 'Amina', 'Emeka', 'Zainab',
];
const MIDDLE = ['O.', 'A.', 'I.', 'K.', 'M.', 'Ch.', 'B.', ''];
const LAST = [
  'Dickson', 'Okoro', 'Bello', 'Adeyemi', 'Nwosu', 'Yusuf', 'Okafor', 'Hassan', 'Eze', 'Ibrahim',
];
const STATES = [
  ['Lagos', 'Eti-Osa'],
  ['Lagos', 'Ikeja'],
  ['Lagos', 'Surulere'],
  ['Ogun', 'Abeokuta South'],
  ['FCT', 'AMAC'],
  ['Rivers', 'Port Harcourt'],
  ['Kano', 'Nassarawa'],
  ['Enugu', 'Enugu North'],
];

/** Demo NIN always resolves to Baron Dickson (prototype persona). */
export const DEMO_NIN = '23456789012';

function digitsOnly(value: string): string {
  return value.replace(/\D/g, '').slice(0, 11);
}

export function isValidNinFormat(value: string): boolean {
  return /^\d{11}$/.test(digitsOnly(value));
}

function seedFromNin(nin: string): number {
  let h = 0;
  for (let i = 0; i < nin.length; i++) h = (h * 31 + nin.charCodeAt(i)) >>> 0;
  return h;
}

function fakeDob(seed: number): string {
  const year = 1985 + (seed % 20);
  const month = 1 + (seed % 12);
  const day = 1 + (seed % 28);
  return `${String(day).padStart(2, '0')}/${String(month).padStart(2, '0')}/${year}`;
}

/** Sync fake record for a valid 11-digit NIN. */
export function mockNimcRecord(rawNin: string): NimcPerson | null {
  const nin = digitsOnly(rawNin);
  if (!isValidNinFormat(nin)) return null;

  if (nin === DEMO_NIN) {
    return {
      nin,
      firstName: 'Baron',
      middleName: '',
      lastName: 'Dickson',
      fullName: 'Baron Dickson',
      dateOfBirth: '14/03/1994',
      gender: 'Male',
      phone: '+234 801 234 5678',
      stateOfOrigin: 'Lagos',
      lga: 'Eti-Osa',
      photoLabel: 'NIMC photo on file',
    };
  }

  const seed = seedFromNin(nin);
  const firstName = FIRST[seed % FIRST.length];
  const middleName = MIDDLE[seed % MIDDLE.length];
  const lastName = LAST[(seed >> 3) % LAST.length];
  const [stateOfOrigin, lga] = STATES[(seed >> 5) % STATES.length];
  const gender: 'Male' | 'Female' = seed % 2 === 0 ? 'Male' : 'Female';
  const fullName = [firstName, middleName, lastName].filter(Boolean).join(' ');

  return {
    nin,
    firstName,
    middleName,
    lastName,
    fullName,
    dateOfBirth: fakeDob(seed),
    gender,
    phone: `+234 80${String(10000000 + (seed % 89999999)).slice(0, 8)}`,
    stateOfOrigin,
    lga,
    photoLabel: 'NIMC photo on file',
  };
}

/** Simulated async NIMC API call (prototype). */
export function lookupNimcByNin(rawNin: string, delayMs = 1400): Promise<NimcPerson> {
  return new Promise((resolve, reject) => {
    window.setTimeout(() => {
      const record = mockNimcRecord(rawNin);
      if (!record) {
        reject(new Error('Enter a valid 11-digit NIN'));
        return;
      }
      resolve(record);
    }, delayMs);
  });
}

/** Simulated face match against NIMC photo. */
export function simulateFaceMatch(delayMs = 1200): Promise<{ matchScore: number }> {
  return new Promise((resolve) => {
    window.setTimeout(() => {
      resolve({ matchScore: 94 + Math.floor(Math.random() * 5) });
    }, delayMs);
  });
}
