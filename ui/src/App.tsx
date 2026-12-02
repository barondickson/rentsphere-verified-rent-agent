import { BrowserRouter, Navigate, Route, Routes, useParams, useSearchParams } from 'react-router-dom';
import {
  Building2,
  CalendarDays,
  LayoutDashboard,
  Users,
  Wallet,
  BedDouble,
  BookOpen,
  Wrench,
  ClipboardList,
  Handshake,
} from 'lucide-react';
import { OnboardingLayout } from './layouts/OnboardingLayout';
import { TenantLayout } from './layouts/TenantLayout';
import { DashboardLayout } from './layouts/DashboardLayout';
import { RequireAuth } from './components/auth/RequireAuth';
import { Welcome } from './pages/onboarding/Welcome';
import { Verify } from './pages/onboarding/Verify';
import { HIDGenerated } from './pages/onboarding/HIDGenerated';
import { Login } from './pages/auth/Login';
import { Home } from './pages/tenant/Home';
import { SearchPage } from './pages/tenant/Search';
import { PropertyDetails } from './pages/tenant/PropertyDetails';
import { Booking } from './pages/tenant/Booking';
import { Bookings } from './pages/tenant/Bookings';
import { Services } from './pages/tenant/Services';
import { Profile } from './pages/tenant/Profile';
import { LandlordDashboard } from './pages/landlord/Dashboard';
import { HotelDashboard } from './pages/hotel/Dashboard';
import { ArtisanDashboard } from './pages/artisan/Dashboard';
import { AgentDashboard } from './pages/agent/Dashboard';
import { Architecture } from './pages/Architecture';
import { PayRent } from './pages/pay/PayRent';
import { RentDue } from './pages/pay/RentDue';
import { Received } from './pages/pay/Received';

const landlordNav = [
  { to: '/landlord', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/landlord/properties', label: 'Properties', icon: Building2 },
  { to: '/landlord/tenants', label: 'Renters', icon: Users },
  { to: '/landlord/earnings', label: 'Earnings', icon: Wallet },
];

const hotelNav = [
  { to: '/hotel', label: 'Overview', icon: LayoutDashboard },
  { to: '/hotel/rooms', label: 'Rooms', icon: BedDouble },
  { to: '/hotel/calendar', label: 'Calendar', icon: CalendarDays },
  { to: '/hotel/bookings', label: 'Bookings', icon: BookOpen },
];

const artisanNav = [
  { to: '/artisan', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/artisan/jobs', label: 'Jobs', icon: ClipboardList },
  { to: '/artisan/services', label: 'Services', icon: Wrench },
];

const agentNav = [
  { to: '/agent', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/agent/listings', label: 'Listings', icon: Building2 },
  { to: '/agent/clients', label: 'Clients', icon: Handshake },
];

function Placeholder({ title }: { title: string }) {
  return (
    <div className="rounded-2xl bg-card p-10 text-center shadow-sm ring-1 ring-ink/10">
      <h2 className="text-xl font-bold">{title}</h2>
      <p className="mt-2 text-sm text-ink/50">
        Linked from sidebar for prototype navigation. Primary content lives on the main dashboard view.
      </p>
    </div>
  );
}


function RedirectMarket({ base }: { base: string }) {
  const { id } = useParams();
  const [search] = useSearchParams();
  const q = search.toString();
  const path = id ? `${base}/${id}` : base;
  return <Navigate to={q ? `${path}?${q}` : path} replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Onboarding + shared marketplace login */}
        <Route element={<OnboardingLayout />}>
          <Route path="/" element={<Welcome />} />
          <Route path="/login" element={<Login />} />
          <Route path="/onboarding/verify" element={<Verify />} />
          <Route path="/onboarding/hid" element={<HIDGenerated />} />
        </Route>

        {/* Market (consumer marketplace) — soft-gated */}
        <Route
          element={
            <RequireAuth hintRole="tenant">
              <TenantLayout />
            </RequireAuth>
          }
        >
          <Route path="/market" element={<Home />} />
          <Route path="/market/search" element={<SearchPage />} />
          <Route path="/market/property/:id" element={<PropertyDetails />} />
          <Route path="/market/booking/:id" element={<Booking />} />
          <Route path="/market/bookings" element={<Bookings />} />
          <Route path="/market/services" element={<Services />} />
          <Route path="/market/profile" element={<Profile />} />
        </Route>

        {/* Legacy flat market paths → /market/... */}
        <Route path="/home" element={<Navigate to="/market" replace />} />
        <Route path="/search" element={<RedirectMarket base="/market/search" />} />
        <Route path="/property/:id" element={<RedirectMarket base="/market/property" />} />
        <Route path="/booking/:id" element={<RedirectMarket base="/market/booking" />} />
        <Route path="/bookings" element={<Navigate to="/market/bookings" replace />} />
        <Route path="/services" element={<Navigate to="/market/services" replace />} />
        <Route path="/profile" element={<Navigate to="/market/profile" replace />} />

        {/* /tenant/... → /market/... */}
        <Route path="/tenant" element={<Navigate to="/market" replace />} />
        <Route path="/tenant/*" element={<Navigate to="/market" replace />} />

        {/* Landlord */}
        <Route
          path="/landlord"
          element={
            <RequireAuth hintRole="landlord">
              <DashboardLayout title="Landlord" nav={landlordNav} />
            </RequireAuth>
          }
        >
          <Route index element={<LandlordDashboard />} />
          <Route path="properties" element={<Placeholder title="Properties" />} />
          <Route path="tenants" element={<Placeholder title="Renters" />} />
          <Route path="earnings" element={<Placeholder title="Earnings" />} />
        </Route>

        {/* Hotel */}
        <Route
          path="/hotel"
          element={
            <RequireAuth hintRole="hotel">
              <DashboardLayout title="Hotel" nav={hotelNav} brandColor="bg-accent" />
            </RequireAuth>
          }
        >
          <Route index element={<HotelDashboard />} />
          <Route path="rooms" element={<Placeholder title="Rooms" />} />
          <Route path="calendar" element={<Placeholder title="Calendar" />} />
          <Route path="bookings" element={<Placeholder title="Bookings" />} />
        </Route>

        {/* Artisan */}
        <Route
          path="/artisan"
          element={
            <RequireAuth hintRole="artisan">
              <DashboardLayout title="Artisan" nav={artisanNav} brandColor="bg-success" />
            </RequireAuth>
          }
        >
          <Route index element={<ArtisanDashboard />} />
          <Route path="jobs" element={<Placeholder title="Jobs" />} />
          <Route path="services" element={<Placeholder title="Services offered" />} />
        </Route>

        {/* Agent */}
        <Route
          path="/agent"
          element={
            <RequireAuth hintRole="agent">
              <DashboardLayout title="Agent" nav={agentNav} />
            </RequireAuth>
          }
        >
          <Route index element={<AgentDashboard />} />
          <Route path="listings" element={<Placeholder title="Listings" />} />
          <Route path="clients" element={<Placeholder title="Clients" />} />
        </Route>

        {/* Legacy gov/API paths — product lives on rentsphere-gov only */}
        <Route path="/gov/*" element={<Navigate to="/" replace />} />
        <Route path="/api/*" element={<Navigate to="/" replace />} />

        <Route path="/architecture" element={<Architecture />} />
        <Route path="/pay" element={<PayRent />} />
        <Route path="/pay/request" element={<RentDue />} />
        <Route path="/pay/received" element={<Received />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
