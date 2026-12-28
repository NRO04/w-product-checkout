# API

Backend of the product checkout, built with NestJS and TypeScript.

## Run it

You need PostgreSQL 18 or later, because it generates the UUIDv7 ids. The
`compose.yaml` of the repository starts one, and `.env.example` already points to it. Copy that file to
`.env` and fill in the sandbox keys of the payment gateway. Then, from the repository root:

```bash
pnpm install
pnpm db:up      # PostgreSQL in Docker
pnpm db:setup   # creates the tables and adds the products
pnpm --filter api start:dev
```

The API listens on `http://localhost:3000`. Set `PORT` to change it.

## Documentation

With the API running, open `http://localhost:3000/api/docs` to see every endpoint and try it. The OpenAPI
document is in `/api/docs-json`.

It comes from the same Zod schemas that validate the requests and give the responses their type, so
there's no separate description of the fields to keep up to date.

The page is [Scalar](https://github.com/scalar/scalar), loaded from a CDN, so it needs internet.

## Versions

The version goes in the URL, like `/api/v1/products`. Everything is version 1 for now, except `/api/health`,
which doesn't have one.

If a change breaks what the clients already use, like removing a field, that endpoint gets a
`@Version("2")` next to the old one and the rest stay in version 1. Adding an endpoint or an optional
field doesn't need a new version.

## When something fails

Every error has the same format, with a `code` for the client and a `requestId`. That id is also in the
`X-Request-Id` header and in the logs, so it's what you need to find what happened.

If the database can't be reached in 5 seconds, the API responds 503 `SERVICE_UNAVAILABLE`. A client
that was buying can send the same purchase again with the same key.

If the gateway rejects the private key, the purchase ends as `ERROR` and the log has an error that
says which variable to check. The customer only sees that the payment couldn't be processed.

When the process receives `SIGTERM`, it finishes the current requests and closes the database before
stopping.

## How a purchase is resolved

The units leave the stock **before** charging the card, and they go back if the payment fails. If
they left after the payment, two people could pay for the same last unit and one of them would need
a refund.

A purchase starts as `PENDING`. Each `GET /api/v1/transactions/:id` asks the gateway how the payment is
going, so the client only has to repeat it every few seconds until the status changes:

| What the gateway says          | Status                          | Units             |
| ------------------------------ | ------------------------------- | ----------------- |
| Approved                       | `APPROVED`                      | Sold              |
| Declined, voided or failed     | `DECLINED`, `VOIDED` or `ERROR` | Back in the stock |
| Still processing, or no answer | `PENDING`                       | On hold           |

If the gateway never answered the charge, there's no payment id to ask for, so the API looks for the
payment by the reference of the purchase. When the gateway says that it doesn't have it and more than
5 minutes have passed, the charge isn't coming: the transaction ends as `ERROR` and the units go
back. While the gateway can't be asked, they stay on hold, because the card may have been charged.

Two requests can get the result at the same time, but only the first one changes the transaction, so
the units never go back twice.

If the customer closes the page, nobody asks again. A job runs every minute and checks the
transactions that have been `PENDING` for more than 2 minutes, in the same way as the `GET`. Set
`RECONCILIATION_ENABLED=false` to turn it off, for example if something else runs it.

A payment that the gateway still reports as `PENDING` keeps its units on hold, because it can still be
approved.

The gateway can also notify the results with webhooks, but the sandbox account is shared, so the API
asks instead.

## Repeating a purchase

Every purchase needs an `Idempotency-Key`, a UUID that the client creates for each payment attempt. If
the answer gets lost, the client sends the same purchase with the same key:

| What arrives with the key | Response                                      |
| ------------------------- | --------------------------------------------- |
| A new key                 | 201, and the card is charged                  |
| The same purchase again   | 200 with the saved transaction, and no charge |
| A different purchase      | 422 `IDEMPOTENCY_KEY_REUSED`, and no charge   |

Two purchases are the same if the product, the units, the customer, the delivery and the card match.
The tokens of the gateway can change, because the client may need new ones to try again.

If the price of the product changed in between, the saved transaction keeps the one it had, because
that's the amount sent to the gateway.

After a failed payment, trying again is a new attempt and needs a new key.

## Security

- **Security headers:** Nest adds them to every response, errors included. The API only sends JSON, so
  its content security policy blocks everything. Only `/api/docs` has a more relaxed one, to load
  Scalar.
- **CORS:** only the websites in `CORS_ALLOWED_ORIGINS` can call the API from a browser. It's a list
  of origins separated by commas, without a path or a final slash, and the API doesn't start if one
  of them is wrong. By default it allows `http://localhost:5173`. Set it if the web app is in another
  address.
- **Limits:** each IP can make 10 purchases per minute, and 100 requests per minute to each of the
  other endpoints. Only `/api/health` has no limit. After that the API responds 429, and `Retry-After`
  says how many seconds to wait. A purchase has 10 units at most. The counters are in memory, so with
  several instances each one has its own.
- **Proxies:** behind a load balancer or a CDN, set `TRUSTED_PROXIES` to how many there are. Otherwise
  every client seems to have the same IP and they share the limit.
- **Card data:** the number and the CVC never reach the API. The browser exchanges them for a token.

HTTPS isn't handled here: it has to come from whatever is in front of the API.

## Test it

```bash
pnpm --filter api test       # all the tests
pnpm --filter api test:cov   # the same, with coverage
```

They don't need Docker or a database: the queries run against an in-memory Postgres. The payment
gateway is always faked, so nothing leaves your machine. GitHub Actions also runs them on every pull
request, and `test:cov` fails if the coverage goes below 80%.

The test scripts pass `--experimental-vm-modules` to Node because Nest 12 is published
as ES modules only, and Jest needs that flag to load it.

## Build it

```bash
pnpm --filter api build
pnpm --filter api start:prod
```
