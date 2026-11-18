import { Outlet, useLocation } from 'react-router-dom';
import { AppShell } from '../components/AppShell';
import { BottomNav } from '../components/BottomNav';
import { PrototypeModes } from '../components/PrototypeModes';
import { ThemeToggle } from '../components/ThemeToggle';

export function TenantLayout() {
  const { pathname } = useLocation();
  // Home + Profile already show an onBrand toggle in their headers
  const showFloating =
    !pathname.endsWith('/market') &&
    pathname !== '/market/' &&
    !pathname.includes('/market/profile');

  return (
    <div className="relative">
      {showFloating && (
        <div className="fixed right-4 top-4 z-50 md:right-6 md:top-5">
          <ThemeToggle compact />
        </div>
      )}
      <div className="fixed bottom-4 left-4 z-50 hidden max-w-xs lg:block">
        <PrototypeModes compact />
      </div>
      <AppShell footer={<BottomNav />}>
        <Outlet />
      </AppShell>
    </div>
  );
}
