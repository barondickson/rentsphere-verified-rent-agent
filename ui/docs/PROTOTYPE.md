# RentSphere Prototype Inventory

**Product:** Nigeria’s digital housing infrastructure (UI/UX prototype)  
**Tagline:** Trusted Housing Starts Here  
**Live URL:** https://rentsphere-delta.vercel.app  
**Codebase:** `/workspace/rentsphere`  
**Stack:** Vite 8 · React 19 · TypeScript · Tailwind CSS 4 · React Router 7 · Lucide icons  
**Data:** Mock only (`src/data/mock.ts`). No backend, no real payments, no live KYC.

This document inventories what **exists in the prototype today**. Roadmap or ideation items that are not built are marked **Not built**.

---

## 1. How to run and deploy

### Local

```bash
cd /workspace/rentsphere
npm install
npm run dev          # http://localhost:5173
npm run build        # tsc -b && vite build → dist/
npm run preview      # preview production build
npm run lint         # oxlint
```

### Deploy

| Target | Notes |
|--------|--------|
| **Vercel (live)** | Project `rentsphere`, production URL `https://rentsphere-delta.vercel.app`. SPA rewrite in `vercel.json` → `/index.html`. |
| **Netlify** | `netlify.toml` + `public/_redirects` SPA fallbacks. See `DEPLOY.md`. |

Redeploy (Vercel):

```bash
cd /workspace/rentsphere
vercel --prod --yes
```

---

## 2. Design system

Defined in `src/index.css` (`@theme`) and used via Tailwind tokens.

| Token | Value | Usage |
|-------|--------|--------|
| Primary | `#0A2540` Deep Blue | Headers, brand, primary buttons |
| Primary light | `#123556` | Gradients, secondary brand |
| Success / Verified | `#00A86B` | Verified badges, trust, success CTAs |
| Success light | `#E6F7F0` | Verified backgrounds |
| Accent (Book / Pay) | `#FF7A00` | Book, pay, active nav, orange CTAs |
| Accent light | `#FFF0E6` | Accent backgrounds |
| Surface | `#F5F7FA` | Page background |
| Danger | `#DC2626` | Flag / destructive |
| Type | Inter | Body and UI |

**Motion / utilities**

| Class | Effect |
|-------|--------|
| `pulse-verified` | Green glow pulse on verified badges / avatars |
| `animate-fade-in` | Short fade + rise on screen enter |
| `animate-spin-slow` | Slow spin (verification shield) |
| `scrollbar-hide` | Hide horizontal scrollbars on carousels |

**Reusable UI** (`src/components/ui/`)

| Component | Role |
|-----------|------|
| `Button` | Variants: primary, secondary, success, accent, danger, ghost. Sizes sm/md/lg. `fullWidth`. |
| `Badge` | Kinds: verified (optional pulse), featured, new, status. |
| `PropertyCard` | Listing card → `/property/:id`. Compact horizontal or full width. |

**Chrome**

| Component | Role |
|-----------|------|
| `PhoneFrame` | ~390px phone shell for onboarding + tenant app |
| `BottomNav` | Tenant: Home, Search, Bookings, Services, Profile |
| `PrototypeModes` | Jump links across all role modes |

---

## 3. Layouts and navigation modes

| Layout | Routes | Presentation |
|--------|--------|----------------|
| `OnboardingLayout` | `/`, `/onboarding/*` | Phone frame |
| `TenantLayout` | `/home`, `/search`, `/property/:id`, `/booking/:id`, `/bookings`, `/services`, `/profile` | Phone frame + bottom nav |
| `DashboardLayout` | `/landlord/*`, `/hotel/*`, `/artisan/*`, `/agent/*`, `/gov/*`, `/api/*` | Full-width sidebar (desktop) + mobile header |
| Standalone | `/architecture` | Full-width marketing/docs page |

**Prototype modes** (footer / sidebar / fixed bottom-left on large screens): Onboarding, Tenant, Landlord, Hotel, Artisan, Agent, Government, API Portal, Architecture.

**Onboarding roles** (`src/lib/roles.ts`): `tenant` | `landlord` | `hotel` | `artisan` | `agent`. Query `?role=` drives copy, HID prefix, score labels, and post-HID destination. Government and API partners are not onboarding roles; they use Prototype modes only.

---

## 4. Screens and routes (complete)

### 4.1 Onboarding (phone)

| Route | Screen | Status | What it does |
|-------|--------|--------|----------------|
| `/` | Welcome | **Built** | Role pickers (Tenant, Landlord, Agent, Hotel, Artisan). Default CTA: Get started as Tenant. |
| `/onboarding/verify?role=` | Identity Verification | **Built (mocked)** | Phone, email, typed 11-digit NIN → mock NIMC fetch/confirm → face camera/upload + simulated match → Verified → Generate HID. No BVN / gov ID upload. |
| `/onboarding/hid?role=` | HID Generated | **Built (mocked)** | Role-specific HID card, score, Level 3, Continue to role destination. |

**Role HID values (static mock)**

| Role | HID label | HID value | Score label | Score | Destination |
|------|-----------|-----------|-------------|-------|-------------|
| Tenant | Housing ID | `RS-2349-8812` | Rental Score | 82 | `/home` |
| Landlord | Landlord HID | `LL-4821-9033` | Host Score | 88 | `/landlord` |
| Hotel | Host HID | `HT-7712-4401` | Property Score | 91 | `/hotel` |
| Artisan | Artisan HID | `AR-3390-2156` | Service Score | 86 | `/artisan` |
| Agent | Agent HID | `AG-5508-7721` | Broker Score | 84 | `/agent` |

### 4.2 Tenant app (phone + bottom nav)

| Route | Screen | Status | What it does |
|-------|--------|--------|----------------|
| `/home` | Home | **Built** | Lagos location, search entry, Featured Verified, Hotels Near You, Long-Term Rentals, Book an Artisan CTA. |
| `/search` | Search | **Built** | Query, Verified-only toggle (default ON), type chips (All / Apartment / Short-let / Hotel / House), area chips (Lekki, VI, Ikeja, Yaba). Supports `?type=`. |
| `/property/:id` | Property Details | **Built** | Gallery, badges, Trust Panel (ownership / documents / landlord), rent reliability chart, map placeholder, Schedule Visit + Book Now. |
| `/booking/:id` | Booking flow | **Built (mocked)** | Phases: Summary → HID check → Payment (card / transfer / wallet) → Confirmation + receipt. `?mode=visit` labels as Schedule Visit. |
| `/bookings` | Bookings list | **Built** | Mock bookings with status chips; links to property. |
| `/services` | Artisan Services | **Built (mocked)** | Category filter; Request service → local “Request sent” state (no backend). |
| `/profile` | Housing ID Profile | **Built (mocked)** | Score, Level 3, tabs (History / Bookings / Payments / Documents), privacy toggles (banks / landlords). |

### 4.3 Dashboards (full web)

Primary content lives on the **index** route for each role. Sidebar child routes exist for navigation realism but render a **Placeholder** (“Primary content lives on the main dashboard view”).

#### Landlord (`/landlord`)

| Route | Status | Content |
|-------|--------|---------|
| `/landlord` | **Built** | Metrics (earnings, occupancy, properties, tenants), Add Property mock form, property list, recent activity, Tenant HID Verify lookup. |
| `/landlord/properties` | Placeholder | Sidebar only |
| `/landlord/tenants` | Placeholder | Sidebar only |
| `/landlord/earnings` | Placeholder | Sidebar only |

#### Hotel (`/hotel`)

| Route | Status | Content |
|-------|--------|---------|
| `/hotel` | **Built** | Occupancy / arrivals / ADR, rooms list, calendar placeholder, Guest HID Verify (Check-in), recent bookings table. |
| `/hotel/rooms` | Placeholder | Sidebar only |
| `/hotel/calendar` | Placeholder | Sidebar only |
| `/hotel/bookings` | Placeholder | Sidebar only |

#### Artisan (`/artisan`)

| Route | Status | Content |
|-------|--------|---------|
| `/artisan` | **Built** | Open jobs, service score 86, monthly earnings, nearby requests, Artisan HID card. |
| `/artisan/jobs` | Placeholder | Sidebar only |
| `/artisan/services` | Placeholder | Sidebar only |

#### Agent (`/agent`)

| Route | Status | Content |
|-------|--------|---------|
| `/agent` | **Built** | Active listings, clients, commission MTD, brokered properties, Agent HID card. |
| `/agent/listings` | Placeholder | Sidebar only |
| `/agent/clients` | Placeholder | Sidebar only |

#### Government (`/gov`)

| Route | Status | Content |
|-------|--------|---------|
| `/gov` | **Built** | Registry metrics, national rent trends chart, housing map placeholder, registry search + Approve/Flag (mock), API settings panel. |
| `/gov/registry` | Placeholder | Sidebar only (search UI is on index) |
| `/gov/map` | Placeholder | Sidebar only (map placeholder is on index) |
| `/gov/settings` | Placeholder | Sidebar only (API settings are on index) |

#### API Portal (`/api`)

| Route | Status | Content |
|-------|--------|---------|
| `/api` | **Built** | Live HID lookup (mock), usage & billing (mock ₦4/lookup), sample `POST /api/v1/verify-hid` request/response. |
| `/api/docs` | Placeholder | Sidebar only |
| `/api/billing` | Placeholder | Sidebar only (billing summary is on index) |

### 4.4 Architecture

| Route | Status | Content |
|-------|--------|---------|
| `/architecture` | **Built** | Client → API Gateway → Auth / Listing / Payment → Housing ID DB → Verification API → Banks / Employers / Hotels. Security cards: AES-256, OAuth2, RBAC. Sample verify-hid payload. |

### 4.5 Catch-all

| Route | Behaviour |
|-------|-----------|
| `*` | Navigate to `/` |

---

## 5. Components inventory

```
src/
  App.tsx                 # Router + nav configs + Placeholder
  main.tsx
  index.css               # Design tokens + animations
  lib/roles.ts            # Onboarding role config
  data/mock.ts            # USER, PROPERTIES, ARTISANS, BOOKINGS, formatters
  layouts/
    OnboardingLayout.tsx
    TenantLayout.tsx
    DashboardLayout.tsx
  components/
    PhoneFrame.tsx
    BottomNav.tsx
    PrototypeModes.tsx
    ui/Button.tsx
    ui/Badge.tsx
    ui/PropertyCard.tsx
  pages/
    onboarding/ Welcome, Verify, HIDGenerated
    tenant/     Home, Search, PropertyDetails, Booking, Bookings, Services, Profile
    landlord/   Dashboard
    hotel/      Dashboard
    artisan/    Dashboard
    agent/      Dashboard
    gov/        Admin
    api/        Portal
    Architecture.tsx
```

---

## 6. Mock data summary

Source: `src/data/mock.ts`. Prices in **₦**. Locations: Lekki, VI, Ikeja, Yaba, Surulere (Lagos).

### Demo user

| Field | Value |
|-------|--------|
| Name | Baron Dickson |
| Phone | +234 801 234 5678 |
| Email | baron.dickson@email.com |
| HID | RS-2349-8812 |
| Rental score | 82 |
| Verification | Level 3 - Fully Verified |

### Properties (8)

| ID | Title | Type | Price | Verified |
|----|-------|------|-------|----------|
| p1 | Lekki Phase 1 Luxury Apartment | apartment | ₦4,500,000/yr | Yes (featured) |
| p2 | Victoria Island Waterfront Flat | shortlet | ₦85,000/night | Yes (featured) |
| p3 | Eko Hotels & Suites - Deluxe Room | hotel | ₦120,000/night | Yes (featured) |
| p4 | Ikeja GRA Family Duplex | house | ₦3,200,000/yr | Yes (new) |
| p5 | Yaba Tech Hub Studio | apartment | ₦1,800,000/yr | Yes (docs pending) |
| p6 | Lekki Short-Let Penthouse | shortlet | ₦150,000/night | Yes (featured, new) |
| p7 | Radisson Blu Anchorage - Club Room | hotel | ₦95,000/night | Yes |
| p8 | Surulere Compact 2-Bed | apartment | ₦1,200,000/yr | **No** (ownership/docs pending) |

Each property includes: amenities, landlord name, ownership/documents flags, 8-point rent history series, Unsplash images.

### Artisans (6)

Categories: Plumbing, Electrical, Cleaning, Repairs. Prices from ₦10,000-₦25,000. One unverified (`WattWise Electric`).

### Bookings (3)

| ID | Property | Status | Amount |
|----|----------|--------|--------|
| b1 | VI Waterfront Flat | upcoming | ₦255,000 |
| b2 | Eko Hotels Deluxe | completed | ₦240,000 |
| b3 | Lekki Phase 1 Apt | confirmed | ₦4,500,000 |

---

## 7. User flows (what the prototype demonstrates)

### A. Role onboarding → HID → dashboard / home

1. Welcome → pick role (or Get started as Tenant).  
2. Verify: phone/email, type 11-digit NIN → mock NIMC details confirm → face photo (camera/upload) → match.  
3. Identity Verified → Generate HID.  
4. HID card → Continue → role destination (`/home` or role dashboard).

### B. Tenant discover → trust → book → pay

1. Home carousels or Search (Verified-only default).  
2. Property Details: Trust Panel + rent chart.  
3. Book Now or Schedule Visit → Booking Summary → HID Check Passed → Payment method → Confirmed receipt linked to HID.  
4. Bookings / Profile show linked stays and documents (static).

### C. Tenant book artisan

1. Home CTA or Services tab.  
2. Filter category → Request service → “Request sent” (client state only).

### D. Landlord verify tenant + list property

1. `/landlord` → Tenant HID Verify → mock match (Baron Dickson / score 82).  
2. Add Property → mock form Save draft (no persistence).

### E. Hotel guest check-in

1. `/hotel` → Guest HID Verify → Check-in → Guest cleared.

### F. Government registry oversight

1. `/gov` → metrics + rent trends + registry search.  
2. Approve / Flag (Flag shows mock toast text).

### G. B2B Verification API

1. `/api` → enter HID → Verify → consent/audit messaging.  
2. Usage & billing mock (Enterprise, ₦4.00 / lookup).  
3. Architecture page shows system diagram + same sample API.

---

## 8. What is real vs mocked

| Capability | In prototype | Notes |
|------------|--------------|--------|
| UI routes & navigation | Real | Client-side React Router |
| Design system / layouts | Real | Tailwind + components |
| Filtering search / categories | Real (in-memory) | Against `PROPERTIES` / `ARTISANS` |
| KYC (NIN typed → NIMC mock → face) | **Mocked** | No real NIMC credentials; camera/upload selfie; simulated match |
| HID issuance | **Mocked** | Static IDs per role |
| Payments | **Mocked** | Card fields prefilled; no gateway |
| Booking persistence | **Mocked** | Confirmation does not append to `BOOKINGS` |
| Artisan request | **Mocked** | Local React state only |
| HID verify (landlord / hotel / API) | **Mocked** | Always shows demo user when Verify clicked |
| Maps | **Placeholder** | Gradient + pin label |
| Sidebar sub-pages | **Placeholder** | Linked for nav realism |
| Backend / auth / DB | **Not built** | Architecture describes intended target |
| Live Verification API | **Not built** | Sample JSON only |
| Real government registry | **Not built** | Mock metrics and rows |
| AES-256 / OAuth2 / RBAC | **Documented intent** | Shown as architecture/security notes, not implemented |

---

## 9. Intended architecture (from `/architecture`)

```
Mobile App (Tenant / Artisan) ─┐
Web App (Landlord / Hotel / Gov)─┼→ API Gateway (rate limit · TLS · routing)
                                 ├→ Auth (HID) - OAuth2 · RBAC
                                 ├→ Listing Svc - Search · Trust
                                 ├→ Payment Svc - Card · Transfer · Wallet
                                 └→ Housing ID Database
                                      (Tenants · Landlords · Scores · Contracts · Consent)
                                      └→ Verification API  POST /api/v1/verify-hid
                                           → Banks · Employers · Hotels
```

**Sample contract (documented, not live):**

Request: `hid`, `partner_id`, `purpose`, `consent_token`  
Response: `status`, `hid`, `full_name`, `rental_score`, `verification_level`, `address_history`, `flags`

---

## 10. Related docs

| Doc | Path |
|-----|------|
| Business logic by stakeholder | [BUSINESS_LOGIC.md](./BUSINESS_LOGIC.md) |
| Docs index | [README.md](./README.md) |
| Root project README | `../README.md` |
| Deploy notes | `../DEPLOY.md` |

Shareable standalone copies (no relative links): `/workspace/rentsphere-docs/`.
