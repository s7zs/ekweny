# 8aseel & Makwa · غسيل و مكوة

A bilingual laundry marketplace and shop-management app for Egypt. Customers and shop owners use one codebase with separate, role-based experiences. Built with Expo SDK 58, React Native and TypeScript.

**This is a frontend demo.** There is no server. All data lives on the device, behind an API layer that a real backend can replace.

## Run it

```bash
npm install
```

```bash
npm run web
```

`npm run android` and `npm run ios` need a device or emulator. Other scripts: `npm test`, `npm run typecheck`, `npm run lint`.

## Demo accounts

Every password is `Demo@123`. The sign-in screen has a shortcut for the first six.

| Account | Role |
| --- | --- |
| mohamed@demo.com | Customer with orders, a priced quote and a saved card |
| owner@demo.com | Owner of Fresh Care Laundry and Clean House |
| sara@demo.com | Owner of Blue Wash |
| laundry@demo.com | Laundry employee: moves orders through cleaning stages |
| delivery@demo.com | Driver: sees only their own stops |
| cashier@demo.com | Cashier |
| manager@demo.com | Order manager |
| hany@demo.com | Owner of Premium Dry Clean and Makwa Express |

Things to try:

- Coupons at Fresh Care: `FRESH20`, `WELCOME`, `IRON15`. At Blue Wash: `BLUE10`.
- Test cards: `4242 4242 4242 4242` is approved, `4000 0000 0000 0002` is declined.
- Customer **Settings → Demo tools**: offline mode, maintenance screen, expired session, reset all data.

## What is simulated

| Feature | In the demo | Needed for production |
| --- | --- | --- |
| Data and accounts | Stored on this device; each browser or phone has its own copy | Server and database |
| Access control | Checked in the local API layer and in the screens | The same checks on a server. Data held on a device cannot be truly private from its user |
| Passwords | Hashed on the device | Server-side authentication |
| Verification codes | Shown on screen | SMS or email provider |
| Card payments and refunds | Simulated. Only the last 4 digits, expiry, holder name and a made-up token are kept | Payment gateway |
| InstaPay | The customer types a reference and the shop confirms it by hand | Bank or gateway confirmation, if wanted |
| Notifications | Inside the app only | Push, SMS and email providers |
| Employee invites | Opens WhatsApp, SMS or email with the message ready | Messaging provider to send automatically |
| Two-step sign-in | Labelled as needing integration | SMS provider |
| Maps | Opens Google Maps; distances come from saved coordinates | Maps SDK for an embedded map or live driver tracking |
| Photos | Stored on the device | File storage |
| Problem reports | Stay on the device | Support inbox |
| Terms and privacy policy | Placeholder text | Legal review |
| Help contact address | `support@example.com` | Your real address |

## How it is organised

| Folder | Contents |
| --- | --- |
| `src/app` | Routes only: `(auth)`, `(customer)`, `manage` (shop dashboard), `setup` (shop onboarding) |
| `src/domain` | Types, pricing engine, order workflow, permissions, analytics. No React |
| `src/api` | `auth`, `customer` and `shopApi`: every write goes through here |
| `src/data` | Local store, saving to the device, sample data |
| `src/features` | Shared pieces of the two apps |
| `src/ui` | Design system: theme, components, charts, illustrations |
| `src/i18n` | All text as `[English, Arabic]`, with number, date and currency formats |

### Pricing

Each shop owns its products, services and prices. A price belongs to one product **and** one service, with its own unit: piece, kg, m², pair, set, panel, fixed or on request. Orders keep a copy of the prices they were placed at, so later changes never alter them. Weight and area items are estimates until the shop confirms the measurement.

### Connecting a backend

1. Replace the function bodies in `src/api/*.ts` with requests. Their names, inputs and error codes can stay.
2. Screens read from the local store through `useDb()`. Fill that store from server responses, or replace the hook with a query library.
3. Repeat the rules in `src/domain/authz.ts` and `src/domain/pricing.ts` on the server. Never trust a total or a shop id sent by a device.

## Not tested yet

The Android and iOS bundles compile, but the app has only been used in a desktop browser at phone, tablet and desktop sizes. Try photo picking, location, sharing PDFs and Excel files, and Arabic layout on real phones before relying on them.
