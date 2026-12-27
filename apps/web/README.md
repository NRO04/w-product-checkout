# Web

Storefront of the product checkout, built with React, Vite and TypeScript.

## Run it

Copy `.env.example` to `.env` and fill in the URL and the public key of the payment gateway, from the
same sandbox account that the API uses. Then, from the repository root:

```bash
pnpm install
pnpm --filter web dev
```

The app opens on `http://localhost:5173`, the origin that the API allows by default.

## Routes

Each file in `src/routes` is a page, and `__root.tsx` wraps all of them. TanStack Router generates
`src/routeTree.gen.ts` from those files when the app runs or builds.

## Build it

```bash
pnpm --filter web build
pnpm --filter web preview
```

## Test it

```bash
pnpm --filter web test
pnpm --filter web test:cov
```

The tests open the real pages with a simulated API, and use them as a person would. `src/testing` has
what they share. `test:cov` fails if the coverage is below 80%.
