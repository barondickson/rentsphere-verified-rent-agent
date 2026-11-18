export type OnboardingRole = 'tenant' | 'landlord' | 'hotel' | 'artisan' | 'agent';

export const ONBOARDING_ROLES: OnboardingRole[] = [
  'tenant',
  'landlord',
  'hotel',
  'artisan',
  'agent',
];

export function parseRole(value: string | null | undefined): OnboardingRole {
  if (value === 'market') return 'tenant';
  if (value && ONBOARDING_ROLES.includes(value as OnboardingRole)) {
    return value as OnboardingRole;
  }
  return 'tenant';
}

export interface RoleConfig {
  id: OnboardingRole;
  label: string;
  shortLabel: string;
  welcomeBlurb: string;
  verifySubtitle: string;
  hidTitle: string;
  hidLabel: string;
  hidValue: string;
  scoreLabel: string;
  scoreValue: number;
  scoreHint: string;
  continueLabel: string;
  destination: string;
  cardRole: string;
}

export const ROLE_CONFIG: Record<OnboardingRole, RoleConfig> = {
  tenant: {
    id: 'tenant',
    label: 'Market',
    shortLabel: 'Market',
    welcomeBlurb: 'Find homes & hotels. HID is yours — share when needed.',
    verifySubtitle: 'NIN + face match for your Housing ID',
    hidTitle: 'Housing ID Generated',
    hidLabel: 'Housing ID',
    hidValue: 'RS-2349-8812',
    scoreLabel: 'Rental Score',
    scoreValue: 82,
    scoreHint: 'Excellent',
    continueLabel: 'Continue to Market',
    destination: '/market',
    cardRole: 'Market',
  },
  landlord: {
    id: 'landlord',
    label: 'Landlord',
    shortLabel: 'Landlord',
    welcomeBlurb: 'List & manage verified rental properties',
    verifySubtitle: 'NIN + face match for your Landlord HID',
    hidTitle: 'Landlord HID Generated',
    hidLabel: 'Landlord HID',
    hidValue: 'LL-4821-9033',
    scoreLabel: 'Host Score',
    scoreValue: 88,
    scoreHint: 'Trusted owner',
    continueLabel: 'Continue to Landlord Dashboard',
    destination: '/landlord',
    cardRole: 'Landlord',
  },
  hotel: {
    id: 'hotel',
    label: 'Hotel',
    shortLabel: 'Hotel Host',
    welcomeBlurb: 'Manage stays — HID verify optional (default Off)',
    verifySubtitle: 'NIN + face match for your Host HID',
    hidTitle: 'Host HID Generated',
    hidLabel: 'Host HID',
    hidValue: 'HT-7712-4401',
    scoreLabel: 'Property Score',
    scoreValue: 91,
    scoreHint: 'Premium host',
    continueLabel: 'Continue to Hotel Dashboard',
    destination: '/hotel',
    cardRole: 'Hotel Host',
  },
  artisan: {
    id: 'artisan',
    label: 'Artisan',
    shortLabel: 'Artisan',
    welcomeBlurb: 'Offer verified plumbing, electrical & more',
    verifySubtitle: 'NIN + face match for your Artisan HID',
    hidTitle: 'Artisan HID Generated',
    hidLabel: 'Artisan HID',
    hidValue: 'AR-3390-2156',
    scoreLabel: 'Service Score',
    scoreValue: 86,
    scoreHint: 'Top rated',
    continueLabel: 'Continue to Artisan Dashboard',
    destination: '/artisan',
    cardRole: 'Artisan',
  },
  agent: {
    id: 'agent',
    label: 'Agent',
    shortLabel: 'Agent',
    welcomeBlurb: 'Broker properties with verified clients',
    verifySubtitle: 'NIN + face match for your Agent HID',
    hidTitle: 'Agent HID Generated',
    hidLabel: 'Agent HID',
    hidValue: 'AG-5508-7721',
    scoreLabel: 'Broker Score',
    scoreValue: 84,
    scoreHint: 'Licensed agent',
    continueLabel: 'Continue to Agent Dashboard',
    destination: '/agent',
    cardRole: 'Agent',
  },
};
