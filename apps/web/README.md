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

## Folders

Each feature is in `src/features`, and its `ui` folder says what each file is:

- `pages`: what a route shows.
- `steps`: the steps of the checkout, inside its modal.
- `components`: pieces of a page or a step.
- `hooks`: behavior without markup.

`checkout` also has the layers of a hexagonal architecture, because it has most of the rules:

- `domain`: pure rules, like which cards are valid, and the ports of the payment
  gateway and of the orders.
- `application`: the state of the checkout, its use cases and the port of its storage.
- `infrastructure`: the adapters, for the payment gateway, the orders and `sessionStorage`.

`transactions` shows the result of a payment, and asks for it again until it finishes.

`api` has the queries to our own API, with RTK Query. `src/app/store.ts` receives the adapters, and
`src/main.tsx` creates them. `src/shared` doesn't know any feature.
`src/config` checks the environment variables, and it's the only place that reads them.

## Paying

Before sending an order, the app saves it with a new `Idempotency-Key`. If the answer doesn't arrive,
or the user refreshes, paying again sends the same key, so the card is never charged twice. The key is
only forgotten when the API answers.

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
