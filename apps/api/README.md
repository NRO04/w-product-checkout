# API

Backend of the product checkout, built with NestJS and TypeScript.

## Run it

You need PostgreSQL 18 or later, because it generates the UUIDv7 ids. Copy `.env.example` to `.env`
and fill in the database URL and the sandbox keys of the payment gateway. Then, from the
repository root:

```bash
pnpm install
pnpm --filter api exec drizzle-kit migrate   # creates the tables
pnpm --filter api db:seed                    # adds the products
pnpm --filter api start:dev
```

The API listens on `http://localhost:3000`. Set `PORT` to change it.

## Test it

```bash
pnpm --filter api test       # all the tests
pnpm --filter api test:cov   # the same, with coverage
```

They don't need Docker or a database: the queries run against an in-memory Postgres. The payment
gateway is always faked, so nothing leaves your machine.

The test scripts pass `--experimental-vm-modules` to Node because Nest 12 is published
as ES modules only, and Jest needs that flag to load it.

## Build it

```bash
pnpm --filter api build
pnpm --filter api start:prod
```
