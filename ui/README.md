# RentSphere

Nigeria’s digital housing infrastructure: UI/UX prototype (Vite + React + TypeScript + Tailwind).

**Trusted Housing Starts Here.** Long-term rentals, short-term stays, hotels, artisan services, and person-owned Housing ID (HID). Hotels book without HID by default (Off / Optional / Required). One responsive web app (PWA-ready) for marketplace roles.

## Quick start

```bash
cd /workspace/rentsphere
npm install
npm run dev
```

Open **http://localhost:5173**


### Auth (prototype)
- **One shared marketplace session** (localStorage `rentsphere-auth`) for Market, Landlord, Hotel, Agent, Artisan.
- Welcome: **Get started** (NIN + face signup) · **Log in** (`/login`) for existing users.
- Login skips NIN+face when already onboarded (demo accounts). Soft-gate on role shells when logged out.
- **Logout** on every role shell (Market home/profile, Landlord/Hotel/Agent/Artisan dashboards).
- **Mock demo logins (fake prototype data, not real accounts or credentials):** `market@rentsphere.ng` / `demo1234` (also landlord@, hotel@, agent@, artisan@). Mock OTP: `123456`.
- Do not confuse with **rentsphere-gov** (separate product login).


```bash
npm run build   # production build must succeed
```

## Design system

| Token | Value |
|-------|-------|
| Primary | `#0A2540` Deep Blue |
| Success / Verified | `#00A86B` |
| Accent (Book / Pay) | `#FF7A00` |
| Background | `#F5F7FA` |
| Type | Inter |

## Screens implemented

### Onboarding
1. **Welcome** (`/`), role pickers: Market, Landlord, Agent, Hotel, Artisan
2. **Identity Verification** (`/onboarding/verify`): phone, email, **type NIN (11 digits)** → mock NIMC fetch/confirm → face photo (camera/upload) → Verified. No BVN / gov ID upload.
3. **Housing ID Generated** (`/onboarding/hid`): HID `RS-2349-8812`, score 82, Continue

### Market app (phone + bottom nav)
4. **Home** (`/market`): Lagos, Featured Verified, Hotels, Long-Term, Book an Artisan
5. **Search** (`/market/search`): Verified-only default ON, type & area filters, result cards
6. **Property Details** (`/market/property/:id`): gallery, Trust Panel, rent chart, Book / Schedule Visit
7. **Booking flow** (`/market/booking/:id`): Summary → HID (only if Optional/Required) → Payment → Confirmation. Hotels default Off.
8. **Bookings** (`/market/bookings`)
9. **Services** (`/market/services`): Plumbing / Electrical / Cleaning / Repairs
10. **Housing ID Profile** (`/market/profile`): Baron Dickson, tabs, privacy toggles

### Dashboards (full web)
11. **Landlord** (`/landlord`): metrics, Add Property, HID verify, activity
12. **Hotel** (`/hotel`): rooms/rates, calendar, bookings, guest list, check-in/out, HID setting Off/Optional/Required (default Off)
15. **Architecture** (`/architecture`): system diagram + security notes (AES-256, OAuth2, RBAC)

Use **Prototype modes** (footer / sidebar / fixed bottom-left on desktop) to jump between roles.

## Stack

- Vite 8 · React 19 · TypeScript · Tailwind CSS 4 · React Router 7 · Lucide icons
- Mock data only: no backend
- Day / night mode toggle (class `dark` on `html`, preference in `localStorage` key `rentsphere-theme`)

## Notes

- Market & onboarding use a shared responsive AppShell (full-width desktop, app-like mobile).
- Landlord / Hotel use full-width dashboard layouts. Gov/API live on rentsphere-gov only (marketplace redirects `/gov` `/api` home).
- Pricing in Nigerian Naira (₦); locations: Lekki, VI, Ikeja, Yaba.
