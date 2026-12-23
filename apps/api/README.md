# API

Backend of the product checkout, built with NestJS and TypeScript.

## Run it

From the repository root:

```bash
pnpm install
pnpm --filter api start:dev
```

The API listens on `http://localhost:3000`. Set `PORT` to change it.

## Test it

```bash
pnpm --filter api test       # unit tests
pnpm --filter api test:cov   # unit tests with coverage
pnpm --filter api test:e2e   # end-to-end tests
```

The test scripts pass `--experimental-vm-modules` to Node because Nest 12 is published
as ES modules only, and Jest needs that flag to load it.

## Build it

```bash
pnpm --filter api build
pnpm --filter api start:prod
```
