# RentSphere Business Logic by Stakeholder

**Product:** RentSphere - Nigeria’s digital housing infrastructure  
**Live prototype:** https://rentsphere-delta.vercel.app  
**Currency / market:** Nigerian Naira (₦), Lagos-first (Lekki, VI, Ikeja, Yaba, Surulere)  
**Core asset:** Housing ID (HID) - “like BVN for rentals”

This document describes **business rules and stakeholder logic**. Where the UI prototype already demonstrates a rule, it is marked **In prototype**. Where it is product intent only, it is marked **MVP later** or **Later**. Do not treat Later items as shipped features.

Companion inventory: [PROTOTYPE.md](./PROTOTYPE.md).

---

## Shared platform concepts

### Housing ID (HID)

| Rule | Detail | Status |
|------|--------|--------|
| Purpose | Portable digital housing identity for people and role credentials for hosts / artisans / agents | In prototype (static IDs) |
| Issuance | After phone + email + **typed NIN** (mock NIMC lookup) + facial match to NIN record — **not BVN / no ID upload** | Mocked in onboarding |
| Tenant format | `RS-####-####` (demo: `RS-2349-8812`) | In prototype |
| Landlord | `LL-####-####` | In prototype |
| Hotel host | `HT-####-####` | In prototype |
| Artisan | `AR-####-####` | In prototype |
| Agent | `AG-####-####` | In prototype |
| Verification levels | Level 3 = Fully Verified (phone, email, NIN, face) | Shown as Level 3 |
| Scores | Role-specific trust score (0-100 style): Rental / Host / Property / Service / Broker | Static demo scores |
| Consent | Partners need user consent to access HID data | UI copy + privacy toggles; no real consent store |
| Contracts / receipts | Booking confirmation links receipt + digital contract to HID | Mocked confirmation UI |

### Trust on listings

| Signal | Meaning | Status |
|--------|---------|--------|
| Verified listing | Property passed ownership / document checks | Filter + badge |
| Ownership verified | Title / ownership attestation OK | Trust Panel |
| Documents verified | Lease-ready docs OK | Trust Panel |
| Rent reliability chart | Historical reliability series (8 months in mock) | Chart on details |
| Flag listing | Tenant can tap Flag (UI only) | Button present; no backend |

### Payments (intended)

| Method | Use | Status |
|--------|-----|--------|
| Card (Visa / Mastercard / Verve) | Stays and leases | Mock form |
| Bank transfer | Instant Naira transfer | Method select only |
| RentSphere Wallet | In-app wallet | Method select only |

Effects: payment success creates receipt ID (`RS-RCP-…`), links contract to HID profile, updates bookings (intended). **In prototype:** confirmation screen only; list data does not update.

### Revenue model (platform)

| Stream | Who pays | Status |
|--------|----------|--------|
| Booking / stay take-rate or fee | Tenant / guest (and/or host) | Not charged in prototype |
| Long-term lease facilitation fee | Landlord / agent | Not charged |
| Artisan marketplace fee | Tenant and/or artisan | Request only |
| Verification API (B2B) | Banks, employers, hotels, fintechs | Mock billing ₦4.00 / lookup |
| Featured listings / ads | Landlords / hotels | Badge only |

---

## 1. Tenant / Guest

### Goals

- Find verified long-term homes, short-lets, and hotels in Lagos.
- Book or schedule visits with HID-backed trust.
- Pay in ₦ and keep contracts/receipts on Housing ID profile.
- Hire verified artisans (plumbing, electrical, cleaning, repairs).
- Control who can see HID data (banks, landlords).

### Permissions (intended)

| Can | Cannot (intended) |
|-----|-------------------|
| Search/filter listings; open Trust Panel | See other tenants’ private PII without consent |
| Book / schedule visit; pay | Approve property registry (gov) |
| Request artisans | Issue HID for others |
| Toggle sharing with banks / landlords | Access landlord earnings or gov registry admin |
| View own HID, score, history, documents | Mute partner audit logs |

### Key actions

| Action | Flow | Status |
|--------|------|--------|
| Onboard as Tenant | Welcome → Verify → HID `RS-…` → `/home` | In prototype |
| Discover | Home sections + Search (Verified-only default ON) | In prototype |
| Inspect trust | Property Details Trust Panel + rent chart | In prototype |
| Book / visit | Booking: Summary → HID if Optional/Required → Pay → Confirm (hotels default skip HID) | In prototype (mock pay) |
| Manage stays | Bookings list; Profile tabs | In prototype (static) |
| Hire artisan | Services → Request service | In prototype (local state) |
| Privacy | Share with banks / landlords toggles | In prototype (UI only) |

### Data they see / create

| See | Create / update |
|-----|-----------------|
| Listings, amenities, prices (₦), ratings | Booking intent + payment method choice |
| Own HID, rental score (82 demo), Level 3 | Artisan service request (session) |
| Own bookings, payment rows, documents list | Privacy toggle state (session) |
| Artisan cards (rating, jobs, from-price) | Flag / share taps (no persistence) |

### Housing ID rules (tenant)

- HID is **person-owned** — lives on the tenant/guest account; they choose when to share/verify.
- **Hotels:** booking does **not** require HID by default (`hidVerify: off`). Off = no HID UI; Optional = soft prompt (skip OK); Required = gate before pay.
- **Long-stay rentals:** landlord may request HID before accept (optional unless listing turns it on). Encourage sharing; do not block hotel flow.
- Rental Score affects landlord trust decisions (shown; no hard deny rules coded).
- Lease and short-stay receipts should attach to HID documents (**MVP later** for real storage).

### Consent / privacy

- Default messaging: data encrypted; partners need consent.
- Profile toggles: “Share with banks” (mortgage/loan), “Share with landlords” (applications).
- **MVP later:** revoke consent, purpose-bound tokens, partner audit visible to user.

### Payment / contract effects

- Nightly: nights × rate (demo fixed 3 nights / 5-8 Oct 2026).
- Yearly: full annual rent as total.
- Confirmation: receipt ID + method + linked HID; copy says contract stored on profile.

### Revenue touchpoints

- Platform fee on bookings/stays (**Later**).
- Optional premium verified-tenant benefits (**Later**).

### MVP vs later

| MVP (prototype / near-term) | Later |
|-----------------------------|-------|
| HID onboarding, search, trust panel, book mock, profile privacy UI | Real KYC, payments, escrow, dispute resolution |
| Artisan request button | Job tracking, chat, escrow payout |
| Static bookings | Live calendar inventory, cancellations, refunds |

---

## 2. Landlord / Host (long-term / short-let owner)

### Goals

- List and manage verified properties.
- Verify prospective tenants via HID before accepting.
- Track occupancy, earnings, and activity.
- Build Host Score via verified ownership and good history.

### Permissions

| Can | Cannot |
|-----|--------|
| Add/list properties (mock form) | Access national registry admin tools |
| Verify tenant HID (with consent - intended) | Read bank API billing |
| See own metrics, activity, property status | Impersonate tenant HID issuance |
| Receive rent notifications (mock activity feed) | Change gov Approve/Flag outcomes |

### Key actions

| Action | Detail | Status |
|--------|--------|--------|
| Onboard as Landlord | Role onboarding → `LL-…` → `/landlord` | In prototype |
| Dashboard metrics | Monthly earnings ₦1,850,000; occupancy 92%; 6 properties; 11 tenants | Mock numbers |
| Add Property | Title, location, annual rent, beds → Save draft | Mock (no persist) |
| Tenant HID Verify | Enter HID → match name/score/level | Always demo user |
| Review activity | Verifications, payments, enquiries | Static list |

### Data they see / create

| See | Create |
|-----|--------|
| Own listings status (Occupied / Listed) | Property drafts |
| Tenant HID lookup result (if consented) | Verification requests |
| Earnings / occupancy KPIs | n/a |

### Housing ID rules

- Landlord HID (`LL-…`) identifies the host; Host Score (demo 88).
- Listing verification depends on ownership + documents (shown on tenant Trust Panel).
- Should only pull tenant HID details when tenant has “Share with landlords” (or booking consent) - **enforced later**.

### Consent / privacy

- Tenant screening purpose should use consent token (API pattern).
- Landlord must not store NIN images locally beyond need - **policy later**.

### Payment / contract effects

- Rent received events raise reliability and Host Score (**Later**).
- Failed or disputed rent can lower scores / flag landlord (**Later**; gov Flag UI exists).

### Revenue touchpoints

- Platform listing / success fees (**Later**).
- Featured listing upgrade (**badge exists; commerce Later**).

### MVP vs later

| MVP | Later |
|-----|-------|
| Dashboard + HID verify + add property mock | Full CRUD properties, leases, payouts, messaging |
| Sidebar Properties / Tenants / Earnings | Real dedicated pages (today: placeholders) |

---

## 3. Hotel Operator

### Goals

- Sell rooms via RentSphere hotel inventory.
- Verify guest HID at check-in.
- Monitor occupancy, ADR, arrivals, calendar pressure.

### Permissions

| Can | Cannot |
|-----|--------|
| View rooms, bookings, calendar summary | Edit national registry |
| Guest HID verify / check-in | See other hotels’ P&L |
| Operate under Host HID `HT-…` | Bypass guest consent for deep HID history |

### Key actions

| Action | Detail | Status |
|--------|--------|--------|
| Onboard as Hotel | → `HT-7712-4401`, Property Score 91 → `/hotel` | In prototype |
| Ops KPIs | Rooms occupied, tonight arrivals, ADR ₦98,000 | Mock |
| Rooms board | Occupied / Arriving / Available | Mock |
| Calendar | Month grid; orange = high occupancy nights | Placeholder |
| Guest HID (if setting allows) | Request / verify on booking; Off hides HID UI | Mock |
| Bookings table | Guest, room, dates, HID, amount (₦) | Mock |

### Data they see / create

| See | Create |
|-----|--------|
| Room status, guest names, HID on bookings | Check-in verification events |
| Calendar occupancy hints | n/a |

### Housing ID rules

- Hotel setting: HID verify **Off / Optional / Required** (default **Off**). Guests can always book hotels unless Required.
- Hotel portal may **Request HID verify** on a booking when setting is Optional or Required — not compulsory when Off.
- Host HID identifies the property operator.
- B2B Verification API selling is **not** on this marketplace (lives on rentsphere-gov only).

### Consent / privacy

- Check-in HID lookup should be purpose-limited (hotel stay) and logged - **Later** real audit.
- Prototype shows “Guest cleared” without token entry.

### Payment / contract effects

- Stay payment via tenant booking flow (nightly rates).
- No-show / cancellation policies - **Later**.

### Revenue touchpoints

- Commission on hotel bookings (**Later**).
- API lookups if hotel uses B2B portal (**mock billing on /api**).

### MVP vs later

| MVP | Later |
|-----|-------|
| Dashboard index with rooms, calendar stub, HID check-in | Channel manager sync, real calendar, folio, PMS integration |
| Sidebar Rooms / Calendar / Bookings | Dedicated pages (placeholders today) |

---

## 4. Agent (broker)

### Goals

- Broker verified listings to verified clients.
- Earn commission; maintain Agent HID and Broker Score.
- Request tenant HID with consent when screening clients.

### Permissions

| Can | Cannot |
|-----|--------|
| Manage brokered listings / client counts (mock) | Gov Approve/Flag |
| Hold Agent HID `AG-…` | Pull HID without consent (policy) |
| Add listing CTA (UI) | Landlord payout administration |

### Key actions

| Action | Detail | Status |
|--------|--------|--------|
| Onboard as Agent | → `AG-5508-7721`, Broker Score 84 → `/agent` | In prototype |
| Dashboard KPIs | 12 listings, 28 clients, commission MTD ₦420,000 | Mock |
| Brokered properties | Active / Under offer + interested clients | Mock list |
| Add listing | Button only | No form yet |

### Data they see / create

| See | Create |
|-----|--------|
| Listing pipeline status | Listing intent (**Later**) |
| Commission MTD | Client notes (**Later**) |

### Housing ID rules

- Agent HID proves licensed/verified broker posture (demo “Licensed agent”).
- Copy on dashboard: can request tenant HID **with consent**.

### Consent / privacy

- Client HID access requires consent; agent should not reshare - **Later** enforcement.

### Payment / contract effects

- Commission on closed deals (**Later** calculation).
- Closed leases should still bind landlord + tenant HIDs, with agent as facilitator - **Later**.

### Revenue touchpoints

- Platform cut of agent commission or subscription - **Later**.

### MVP vs later

| MVP | Later |
|-----|-------|
| Agent dashboard + HID card | Listings/clients CRUD, HID request workflow, commission ledger |
| Sidebar Listings / Clients | Real pages (placeholders today) |

---

## 5. Artisan

### Goals

- Offer verified home services near tenants.
- Win jobs; maintain Service Score and Artisan HID.
- Get paid for completed jobs.

### Permissions

| Can | Cannot |
|-----|--------|
| Appear in tenant Services marketplace | Access tenant documents beyond job need |
| See nearby job requests (mock) | Gov registry tools |
| Go available (CTA) | Change listing verification |

### Key actions

| Action | Detail | Status |
|--------|--------|--------|
| Onboard as Artisan | → `AR-3390-2156`, Service Score 86 → `/artisan` | In prototype |
| Dashboard KPIs | Open jobs, score, month earnings ₦185,000 | Mock |
| Nearby requests | Jobs with area, status, pay (₦) | Mock |
| Go available | Button | No state machine |
| Tenant-side request | Tenant taps Request service | Local “Request sent” |

### Data they see / create

| See | Create |
|-----|--------|
| Job board rows | Availability (**Later**) |
| Own Artisan HID | Service catalog (**Later**; sidebar placeholder) |

### Housing ID rules

- Artisan HID visible to tenants when booking services.
- Unverified artisans can appear in data (`verified: false`) but Trust UX prefers verified.

### Consent / privacy

- Job location shared for dispatch; minimize PII - **Later**.

### Payment / contract effects

- Completed jobs show Paid in mock.
- Escrow release on completion - **Later**.

### Revenue touchpoints

- Marketplace fee per job or subscription - **Later**.

### MVP vs later

| MVP | Later |
|-----|-------|
| Artisan dashboard + tenant request mock | Matching, chat, SLA, payouts, reviews loop into score |
| Sidebar Jobs / Services | Real pages (placeholders today) |

---

## 6. Government

### Goals

- Operate a National Housing Registry view: properties, tenants, landlords, HID issuances.
- Monitor rent trends and geographic housing density.
- Approve or flag entities; oversee Verification API posture (read-oriented MVP).

### Permissions

| Can | Cannot (MVP posture) |
|-----|----------------------|
| View aggregate metrics and registry rows | Process card payments |
| Search HID / property / landlord | Act as landlord listing editor |
| Approve / Flag (mock) | Silent unrestricted PII export without policy |
| View API settings summary | n/a |

Prototype labels gov as **Read-only analytics MVP** with Approve/Flag as mock actions.

### Key actions

| Action | Detail | Status |
|--------|--------|--------|
| Open `/gov` | Metrics: properties 128,430; tenants 892,104; landlords 64,220; HID MTD 18,902 | Mock |
| Rent trends | 12-month Lagos metro index bars | Mock chart |
| Housing map | Lagos · Abuja · PH · Ibadan placeholder | Placeholder |
| Registry search | Filter table by HID / location | In-memory filter |
| Approve / Flag | Buttons; Flag sets mock message | Mock |
| API Settings | Status, rate limit 1,000 req/min, partners, AES-256, OAuth2+RBAC | Static |

### Data they see / create

| See | Create |
|-----|--------|
| Registry entities + status (Verified / Flagged / Pending) | Flags / approvals (mock only) |
| National KPIs and API config summary | Policy config (**Later**) |

### Housing ID rules

- Government is authority backstop (“Government-backed HID”) in product narrative.
- Can surface flagged HIDs / landlords to protect market - **workflow Later**.

### Consent / privacy

- Registry access is privileged; audit all lookups - **Later**.
- NDPR-aligned retention and minimization - **Later**.

### Payment / contract effects

- Gov does not take booking fees in MVP story.
- Flags may block bookings or API “verified” status - **Later**.

### Revenue touchpoints

- Public-good registry; monetization via regulated API ecosystem (B2B), not citizen fees in MVP story.

### MVP vs later

| MVP | Later |
|-----|-------|
| Admin dashboard with search + flag mock | Real registry DB, map GIS, case management, SLA |
| Sidebar Registry / Map / Settings | Dedicated pages (placeholders; content mostly on index) |

---

## 7. Organizations (banks / employers / fintechs / partner hotels via Verification API)

### Goals

- Call `POST /api/v1/verify-hid` to screen tenants or guests with consent.
- Receive rental score, verification level, address history, flags.
- Pay per lookup (Enterprise plan mock: **₦4.00** / lookup).

### Permissions

| Can | Cannot |
|-----|--------|
| Authenticate as API partner (intended OAuth2 client credentials) | Obtain data without `consent_token` (intended) |
| Lookup HID for declared `purpose` | Write HID scores directly |
| View usage & billing in portal | Access gov Flag controls |

### Key actions

| Action | Detail | Status |
|--------|--------|--------|
| Open `/api` | Portal KPIs: 1.2M calls MTD, 99.97% success, est. billing ₦4.8M | Mock |
| Live HID Lookup | Enter HID → Verified panel (name, address, score, level) | Mock |
| Review billing | Plan Enterprise; invoice draft; next invoice date | Mock |
| Copy sample request | Sample JSON clipboard | In prototype |
| Read architecture | System diagram + security notes | In prototype |

### Sample API contract (documented)

**Request**

```json
{
  "hid": "RS-2349-8812",
  "partner_id": "bank_gtb_001",
  "purpose": "tenant_screening",
  "consent_token": "cns_9f3a…"
}
```

**Response (200)**

```json
{
  "status": "verified",
  "hid": "RS-2349-8812",
  "full_name": "Baron Dickson",
  "rental_score": 82,
  "verification_level": 3,
  "address_history": [
    { "area": "Lekki Phase 1", "city": "Lagos", "since": "2026-01" }
  ],
  "flags": [],
  "checked_at": "2026-09-30T01:13:00Z"
}
```

### Data they see / create

| See | Create |
|-----|--------|
| Verification payload fields above | Lookup traffic (billed) |
| Usage / invoice summaries | Partner app credentials (**Later**) |

### Housing ID rules

- Only return fields allowed for purpose + consent scope - **Later** field-level policy.
- Empty `flags` means clear; non-empty should drive partner risk workflows - **Later**.

### Consent / privacy

- `consent_token` required in sample; portal states “Consent token validated · audit logged”.
- Tenant toggle “Share with banks” maps to this channel - **wire-up Later**.
- Security intent: AES-256 at rest, TLS in transit, OAuth2, RBAC.

### Payment / contract effects

- Each successful lookup increments billable usage (mock maths on portal).
- Failed consent should not bill or should bill error differently - **Later**.

### Revenue touchpoints

- Primary B2B SaaS revenue: per-lookup + enterprise plans.
- Partners: banks (tenant/mortgage screening), employers (address verification), hotels (guest screening), fintechs (lending / BNPL housing signals).

### MVP vs later

| MVP | Later |
|-----|-------|
| Portal UI + sample API docs + mock lookup/billing | Live gateway, keys, webhooks, SLAs, sandbox |
| Sidebar API Docs / Billing | Full docs site and invoices (placeholders today) |

---

## Cross-stakeholder matrix

| Concern | Tenant | Landlord | Hotel | Agent | Artisan | Gov | Org API |
|---------|--------|----------|-------|-------|---------|-----|---------|
| Has HID type | RS | LL | HT | AG | AR | n/a (authority) | Uses RS (etc.) |
| Onboarding in UI | Yes | Yes | Yes | Yes | Yes | Via mode jump | Via mode jump |
| Pays platform | Fees Later | Fees Later | Commission Later | Commission Later | Fee Later | n/a | ₦ / lookup |
| Verifies others | No | Tenant HID | Guest HID | Client HID (consent) | No | Registry Approve/Flag | verify-hid |
| Creates listings | No | Yes | Rooms | Brokered listings | Services | No | No |
| Privacy control UI | Yes | n/a | n/a | n/a | n/a | Policy Later | consent_token |

---

## Scoring (product intent)

| Score | Holder | Improves when | Risks when |
|-------|--------|---------------|------------|
| Rental Score | Tenant | On-time rent, completed stays, clean flags | Defaults, fraud flags, disputes |
| Host Score | Landlord | Verified docs, positive tenant outcomes | Flags, unresolved complaints |
| Property Score | Hotel host | Occupancy quality, verified ops | Safety / fraud incidents |
| Service Score | Artisan | Completed paid jobs, ratings | No-shows, poor ratings |
| Broker Score | Agent | Closed verified deals, compliance | Misrepresentation flags |

Prototype shows static scores only; no recalculation engine is built.

---

## Implementation boundary (read this before planning)

1. **Built now:** Multi-role UI, mock KYC→HID, tenant marketplace flows, role dashboards, gov/API narrative screens, architecture page.  
2. **Not built:** Real identity providers, payment processors, databases, consent ledger, live Verification API, notifications, chat, maps, RBAC server.  
3. **Placeholders:** Most sidebar child routes; map widgets; some CTAs without persistence.

For screen-level inventory and how to run/deploy, see [PROTOTYPE.md](./PROTOTYPE.md).
