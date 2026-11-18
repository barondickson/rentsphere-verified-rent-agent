import { Outlet } from 'react-router-dom';
import { AppShell } from '../components/AppShell';
import { PrototypeModes } from '../components/PrototypeModes';
import { ThemeToggle } from '../components/ThemeToggle';

export function OnboardingLayout() {
  return (
    <div className="relative">
      <div className="fixed right-4 top-4 z-50">
        <ThemeToggle compact />
      </div>
      <div className="fixed bottom-4 left-4 z-50 hidden max-w-xs lg:block">
        <PrototypeModes compact />
      </div>
      <AppShell>
        <Outlet />
      </AppShell>
    </div>
  );
}
