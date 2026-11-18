import { Link } from 'react-router-dom';
import { Bell } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  AUTO_NUDGE_BANNER,
  NUDGE_CHANNELS,
  getProfileAddress,
  isAutoNudgeDue,
} from '../lib/addressSelfServe';
import { useAuth } from '../lib/auth';
import { USER } from '../data/mock';

/** Prominent auto-nudge strip when Tier 2 Needs reconfirm (demo market@ / landlord). */
export function AutoNudgeBanner({ profilePath = '/market/profile' }: { profilePath?: string }) {
  const { session } = useAuth();
  const [show, setShow] = useState(false);
  const [nudgedAt, setNudgedAt] = useState<string | null>(null);

  useEffect(() => {
    const accountKey = session?.email ?? USER.email;
    const name = session?.name ?? USER.name;
    const profile = getProfileAddress(accountKey, name, USER.hid);
    const due = isAutoNudgeDue(profile) && !!profile.autoNudgedAt;
    setShow(due);
    setNudgedAt(profile.autoNudgedAt);
  }, [session?.email, session?.name]);

  if (!show) return null;

  return (
    <div className="mx-4 mt-4 max-w-3xl rounded-2xl border border-accent/40 bg-accent-light px-4 py-3 shadow-sm md:mx-8 lg:mx-10">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent text-white">
          <Bell className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-accent">{AUTO_NUDGE_BANNER}</p>
          <p className="mt-1 text-[11px] text-ink/60">
            Channels: {NUDGE_CHANNELS.join(' / ')}
            {nudgedAt ? ` · System fired ${nudgedAt}` : ''} · Confirm on Profile to reset the
            90-day window.
          </p>
          <Link
            to={profilePath}
            className="mt-2 inline-flex text-xs font-bold text-accent underline underline-offset-2"
          >
            Confirm address on Profile →
          </Link>
        </div>
      </div>
    </div>
  );
}
