import type { ReactNode } from 'react';

/**
 * Shared responsive shell for market + onboarding (and any future mobile wrap).
 * Mobile: full-bleed app layout. Desktop: full-width page with capped content column.
 * One UI for web and Capacitor/PWA — no separate mobile frame.
 */
export function AppShell({
  children,
  footer,
}: {
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="relative flex min-h-[100dvh] flex-col bg-surface">
      <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col">
        <div className="flex min-h-0 flex-1 flex-col overflow-y-auto scrollbar-hide">
          {children}
        </div>
        {footer}
      </div>
    </div>
  );
}
