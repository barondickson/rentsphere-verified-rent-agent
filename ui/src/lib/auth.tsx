import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { ROLE_CONFIG, type OnboardingRole } from './roles';

const STORAGE_KEY = 'rentsphere-auth';

/** Mock OTP accepted for any demo login. */
export const DEMO_OTP = '123456';

export interface AuthSession {
  name: string;
  email: string;
  phone: string;
  /** Preferred / last role after login or onboarding — same session works for all marketplace shells. */
  preferredRole: OnboardingRole;
  /** True once NIN+face (or demo account) completed — login skips KYC. */
  onboarded: boolean;
  loggedInAt: string;
}

interface DemoAccount {
  name: string;
  email: string;
  phone: string;
  password: string;
  preferredRole: OnboardingRole;
  onboarded: boolean;
}

/** Shared marketplace demo accounts — any of these unlocks the whole marketplace. */
export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    name: 'Baron Dickson',
    email: 'market@rentsphere.ng',
    phone: '+2348012345678',
    password: 'demo1234',
    preferredRole: 'tenant',
    onboarded: true,
  },
  {
    name: 'Ada Landlord',
    email: 'landlord@rentsphere.ng',
    phone: '+2348023456789',
    password: 'demo1234',
    preferredRole: 'landlord',
    onboarded: true,
  },
  {
    name: 'Eko Hotels',
    email: 'hotel@rentsphere.ng',
    phone: '+2348034567890',
    password: 'demo1234',
    preferredRole: 'hotel',
    onboarded: true,
  },
  {
    name: 'Chioma Agent',
    email: 'agent@rentsphere.ng',
    phone: '+2348045678901',
    password: 'demo1234',
    preferredRole: 'agent',
    onboarded: true,
  },
  {
    name: 'Tunde Artisan',
    email: 'artisan@rentsphere.ng',
    phone: '+2348056789012',
    password: 'demo1234',
    preferredRole: 'artisan',
    onboarded: true,
  },
];

interface AuthContextValue {
  session: AuthSession | null;
  ready: boolean;
  login: (session: Omit<AuthSession, 'loggedInAt'> & { loggedInAt?: string }) => void;
  logout: () => void;
  setPreferredRole: (role: OnboardingRole) => void;
  destinationFor: (role?: OnboardingRole) => string;
}

const AuthContext = createContext<AuthContextValue | null>(null);

function readStorage(): AuthSession | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AuthSession;
    if (!parsed?.email || !parsed?.name) return null;
    return parsed;
  } catch {
    return null;
  }
}

function writeStorage(session: AuthSession | null) {
  try {
    if (!session) localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  } catch {
    /* ignore quota / private mode */
  }
}

export function normalizeContact(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, '');
}

export function findDemoAccount(contact: string, password?: string): DemoAccount | null {
  const key = normalizeContact(contact);
  const match = DEMO_ACCOUNTS.find(
    (a) => normalizeContact(a.email) === key || normalizeContact(a.phone) === key,
  );
  if (!match) return null;
  if (password !== undefined && match.password !== password) return null;
  return match;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setSession(readStorage());
    setReady(true);
  }, []);

  const login = useCallback(( partial: Omit<AuthSession, 'loggedInAt'> & { loggedInAt?: string }) => {
    const next: AuthSession = {
      ...partial,
      loggedInAt: partial.loggedInAt ?? new Date().toISOString(),
    };
    writeStorage(next);
    setSession(next);
  }, []);

  const logout = useCallback(() => {
    writeStorage(null);
    setSession(null);
  }, []);

  const setPreferredRole = useCallback((role: OnboardingRole) => {
    setSession((prev) => {
      if (!prev) return prev;
      const next = { ...prev, preferredRole: role };
      writeStorage(next);
      return next;
    });
  }, []);

  const destinationFor = useCallback((role?: OnboardingRole) => {
    const r = role ?? session?.preferredRole ?? 'tenant';
    return ROLE_CONFIG[r].destination;
  }, [session?.preferredRole]);

  const value = useMemo(
    () => ({ session, ready, login, logout, setPreferredRole, destinationFor }),
    [session, ready, login, logout, setPreferredRole, destinationFor],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}

export { STORAGE_KEY as AUTH_STORAGE_KEY };
