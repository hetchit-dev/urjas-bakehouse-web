# Urja's Bakehouse — Web

Storefront and admin panel for Urja's Bakehouse: a small-batch, pickup-only bakery in
Toronto, ON. Handcrafted cheesecakes, brownies, cupcakes, gift hampers, and customizable
celebration cakes.

> **Status: planning.** No application code has been written yet. The architecture,
> backend schema, and configuration checklist are documented below and must be agreed
> before Phase 0 scaffolding begins.

## Documentation

| Document | Contents |
|----------|----------|
| [docs/IMPLEMENTATION_PLAN.md](docs/IMPLEMENTATION_PLAN.md) | Frontend architecture, routing, components, state, TanStack Query strategy, auth, cart, products, checkout, admin, Appwrite, Stripe, permissions, storage, CMS, testing, deployment, delivery phases. |
| [docs/APPWRITE_SETUP.md](docs/APPWRITE_SETUP.md) | Click-by-click **Appwrite** provisioning: project, platforms, database, all 17 tables with every attribute and index, permissions, the single storage bucket, auth, admin team, functions, free-plan limits, and where every ID comes from. |
| [docs/FIREBASE_SETUP.md](docs/FIREBASE_SETUP.md) | The same backend planned on **Firebase** instead — Firestore collections and field types, security rules, composite indexes, Storage, Auth, custom-claim admins, Cloud Functions, the Emulator Suite, and a side-by-side comparison with a recommendation (§16). |
| [docs/CONFIGURATION_STATUS.md](docs/CONFIGURATION_STATUS.md) | Live checklist of what is configured. Names and statuses only — no secrets, ever. |
| [Plans/CLAUDE.md](Plans/CLAUDE.md) | Working rules, brand palette, and constraints for anyone (human or agent) contributing. |

Design references live in [Assets/](Assets/): the locked colour palette and visual style
guide, the character sheet, and the 15-screen website blueprint.

## Planned stack

React 19 · TypeScript · Vite · React Router · TanStack Query · Zustand · Tailwind CSS ·
Appwrite **or** Firebase for auth, database, storage and functions — **not yet decided**, see
`docs/FIREBASE_SETUP.md` §16 · Stripe (deferred)

## Getting started

The project is not scaffolded yet. Once Phase 0 lands:

```bash
npm install
cp .env.example .env.local   # fill in values per docs/APPWRITE_SETUP.md
npm run dev
```

## Conventions

- **All money is stored and computed in integer cents.** Never floats.
- **Order totals are computed server-side** in an Appwrite Function. Client prices are input,
  never truth.
- **No secrets in the repository.** Anything prefixed `VITE_` is public — it ships in the
  JavaScript bundle. API keys and Stripe secrets live only in Appwrite Function environment
  variables.
- **Placeholders, not stock images.** Final photography does not exist yet; every image slot
  uses a local placeholder with descriptive alt text and a fixed aspect ratio.
- Before any feature is called done: `npm run typecheck`, `npm run lint`, `npm run test`, and
  `npm run build` must all pass.
