# Ritmo

A running gear store where you can buy a product with a credit card, from the photo of the shoes to the
result of the payment.

[**Open the store**](https://hiphj8fy6e.execute-api.us-east-1.amazonaws.com) ·
[API documentation](https://hiphj8fy6e.execute-api.us-east-1.amazonaws.com/api/docs) ·
[Postman collection](docs/postman/checkout.postman_collection.json) ·
[Data model](docs/data-model.md)

![The home page of the store, with the featured shoes and the catalog](docs/images/store.webp)

## Contents

- [Try it](#try-it)
- [Run it on your computer](#run-it-on-your-computer)
- [How it's built](#how-its-built)
- [How a payment works](#how-a-payment-works)
- [Data model](#data-model)
- [API](#api)
- [Tests and coverage](#tests-and-coverage)
- [Security](#security)
- [Deployment](#deployment)
- [Decisions and known limits](#decisions-and-known-limits)

## Try it

The payment gateway is in sandbox mode, so no money moves. These cards work with any future date, any
3-digit CVC and any name of at least 5 letters:

| Card                  | Result   |
| --------------------- | -------- |
| `4242 4242 4242 4242` | Approved |
| `4111 1111 1111 1111` | Declined |

![The checkout on a phone: product, card, delivery, summary and result](docs/images/checkout.webp)

1. Choose how many units you want. You already see the total, with the fees.
2. Fill in the card and the delivery. The form recognizes Visa and Mastercard while you type.
3. Review the summary, accept the documents of the gateway and pay.
4. Wait for the result. The page keeps asking until the payment finishes.
5. Go back to the product, with its new stock.

You can also refresh at any step, and you come back to the same place. Only a card you were still typing
is lost, because it's never saved. If you refresh while the payment is being confirmed, you see the same
result and the card is charged only once.

If you pay with the declined card, the units go back to the stock and you only have to write another card.

I designed it for a small phone first, and checked it from 320 px.

## Run it on your computer

You need [Node.js 24](https://nodejs.org), [pnpm 10](https://pnpm.io/installation) and
[Docker](https://www.docker.com). Docker is only for the database.

**1. Install the dependencies and start the database**

```bash
pnpm install
pnpm db:up
```

**2. Create the environment files**

```bash
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env
```

The only values missing are the ones of the payment gateway. They come from its sandbox account:

| File            | Variable                           | Value                                        |
| --------------- | ---------------------------------- | -------------------------------------------- |
| `apps/api/.env` | `PAYMENT_GATEWAY_URL`              | URL of the sandbox API, ending in `/v1`      |
|                 | `PAYMENT_GATEWAY_PRIVATE_KEY`      | Private key, the one that starts with `prv_` |
|                 | `PAYMENT_GATEWAY_INTEGRITY_SECRET` | Integrity secret                             |
| `apps/web/.env` | `VITE_PAYMENT_GATEWAY_URL`         | The same URL                                 |
|                 | `VITE_PAYMENT_GATEWAY_PUBLIC_KEY`  | Public key, the one that starts with `pub_`  |

**3. Create the tables, add the products and start**

```bash
pnpm db:setup
pnpm dev
```

The store opens on <http://localhost:5173>, and the documentation of the API on
<http://localhost:3000/api/docs>.

To stop the database, run `docker compose down`. Add `-v` to delete its data too and start from zero.

## How it's built

It's a pnpm monorepo, and everything is TypeScript.

```text
apps/
  api/      NestJS, PostgreSQL and Drizzle
  web/      React, Vite, Redux Toolkit, TanStack Router and Tailwind CSS
infra/      AWS, with the CDK
docs/       Data model and Postman collection
```

Each one has its own README with the details: [API](apps/api/README.md), [web](apps/web/README.md) and
[infrastructure](infra/README.md).

### Ports and adapters

The API is split by feature: `products`, `checkout` and `transactions`. Each one has the same three
layers, and the dependencies only go inwards:

| Layer            | What it has                                             | What it knows                                |
| ---------------- | ------------------------------------------------------- | -------------------------------------------- |
| `domain`         | The rules, and the ports: what the business needs       | Nothing else                                 |
| `application`    | The use cases                                           | The domain, and Nest to inject what it needs |
| `infrastructure` | Controllers, repositories and the client of the gateway | Everything                                   |

For example, a purchase only knows a `PaymentGateway` interface. The tests give it a fake one, and
changing the provider means writing another adapter.

The checkout of the web app follows the same idea. Its use cases live in `application`, and the store
receives the adapters when it's created, so a component never talks to the gateway directly.

### Errors as values

The use cases follow Railway Oriented Programming. Expected failures, like running out of stock, are
returned instead of thrown. Each step only runs if the previous one went well.

```ts
const result = await this.getProduct.execute(productId);

return result
  .andThen((product) =>
    product.hasStock(quantity) ? ok(product) : err(new InsufficientStockError(productId)),
  )
  .map(({ priceInCents: unitPriceInCents, currency }) =>
    calculateCheckoutSummary({ productId, quantity, unitPriceInCents, currency }, this.fees),
  );
```

The controller is the only place that turns those errors into an HTTP status. TypeScript complains if
one is missing.

### State

Redux has the progress of the checkout, and RTK Query the data of the API. The progress is copied to
`sessionStorage`, so it survives a refresh and disappears with the tab. It has the delivery details too.
Of the card, it only keeps the token, the brand, the last four digits and the installments.

## How a payment works

```mermaid
sequenceDiagram
    actor Customer
    participant Web
    participant Gateway as Payment gateway
    participant API
    participant DB as PostgreSQL

    Customer->>Web: Writes the card
    Web->>Gateway: Card number and CVC
    Gateway-->>Web: Token
    Customer->>Web: Pays
    Web->>API: POST /transactions, with an Idempotency-Key
    API->>DB: Saves it as PENDING and takes the units
    API->>Gateway: Charges the token
    API-->>Web: Transaction number
    loop Until it finishes
        Web->>API: GET /transactions/:id
        API->>Gateway: How is the payment going?
    end
    API->>DB: Approved: confirms the delivery. Failed: returns the units
    Web-->>Customer: Result
```

The units leave the stock before the charge. Taking them later would be simpler, but two people could pay
for the last pair.

The web app saves the payment and its key before sending the order. If the network fails, paying again
sends the same key, and the API returns the transaction that it already has.

If the customer closes the page, a job asks the gateway and finishes the payment.

## Data model

```mermaid
erDiagram
    customers ||--o{ transactions : makes
    products ||--o{ transactions : "is bought in"
    transactions ||--|| deliveries : "is shipped by"

    products {
        uuid id PK
        text sku UK
        text name
        bigint price_in_cents
        integer stock "never below 0"
    }
    customers {
        uuid id PK
        text full_name
        text email UK
        text phone_number
    }
    transactions {
        uuid id PK
        uuid customer_id FK
        uuid product_id FK
        uuid idempotency_key UK
        text reference UK
        enum status "PENDING, APPROVED, DECLINED, VOIDED or ERROR"
        integer quantity
        bigint total_amount_in_cents
        text card_last_four
    }
    deliveries {
        uuid id PK
        uuid transaction_id FK, UK
        enum status "PENDING, CONFIRMED or CANCELLED"
        text address_line_1
        text city
    }
```

These are the main columns. [The data model](docs/data-model.md) has all of them, and why each decision
was made.

## API

| Method | Path                                | What it does                                                                 |
| ------ | ----------------------------------- | ---------------------------------------------------------------------------- |
| `GET`  | `/api/v1/products`                  | Lists the products, with their stock                                         |
| `GET`  | `/api/v1/products/:id`              | Gets a product                                                               |
| `GET`  | `/api/v1/checkout/summary`          | Calculates what a purchase would cost, with the fees                         |
| `POST` | `/api/v1/transactions`              | Creates the customer, the transaction and the delivery, and charges the card |
| `GET`  | `/api/v1/transactions/:id`          | Gets a transaction, with the latest status of its payment                    |
| `GET`  | `/api/v1/transactions/:id/delivery` | Gets the status of a delivery                                                |
| `GET`  | `/api/health`                       | Says if the API is running                                                   |

You can try them in the
[documentation](https://hiphj8fy6e.execute-api.us-east-1.amazonaws.com/api/docs), or import the
[Postman collection](docs/postman/checkout.postman_collection.json). It runs in order, and each request
saves what the next one needs.

## Tests and coverage

They're written with Jest, and they don't need Docker, a database or internet.

```bash
pnpm test       # all of them
pnpm test:cov   # with coverage
```

|         | Tests | Statements | Branches | Functions | Lines  |
| ------- | ----- | ---------- | -------- | --------- | ------ |
| **Web** | 184   | 98.46%     | 95.70%   | 98.94%    | 99.71% |
| **API** | 327   | 95.15%     | 90.33%   | 90.24%    | 94.93% |

The tests of the web app open the real pages and use them as a person would, with a simulated API. The
ones of the API run the real queries against a PostgreSQL in memory. Seven more check the rules of the
infrastructure, like that the database is never public.

GitHub Actions runs everything in each pull request, and it fails below 80%.

## Security

| Risk                        | What protects from it                                                          |
| --------------------------- | ------------------------------------------------------------------------------ |
| Leaking card data           | The number and the CVC go straight to the gateway. The API never receives them |
| Changing the price          | The API calculates the total. What the browser says about prices is ignored    |
| Paying twice                | Idempotency keys, unique in the database                                       |
| Injection and invalid data  | Zod validates each request, and the queries are parameterized                  |
| Cross-site scripting        | A strict Content Security Policy, without inline scripts                       |
| Clickjacking and sniffing   | `frame-ancestors`, `X-Frame-Options` and `X-Content-Type-Options`              |
| Brute force                 | 10 purchases per minute for each IP, and 100 requests to the other endpoints   |
| Reading someone else's data | There's no login, so no endpoint returns names, emails or addresses            |
| Leaking secrets             | They're encrypted in AWS, and they aren't in the repository or in the template |
| Intercepting the traffic    | HTTPS with HSTS                                                                |

## Deployment

```mermaid
flowchart LR
    browser([Browser]) -- HTTPS --> endpoint[API Gateway]
    endpoint -- private link --> server["EC2: nginx, web app and API"]
    server -- TLS --> db[(RDS: PostgreSQL 18)]
    server -- HTTPS --> gateway([Payment gateway])
```

One command creates everything. The server can't be reached from the internet, and the database has no
route to it. A new version is a new machine, and the previous one keeps working until the new one
responds.

[The infrastructure README](infra/README.md) explains how to deploy it, see its logs and remove it.

## Decisions and known limits

- **One product per purchase.** The test describes the purchase of a specific product, so I didn't add a
  cart.
- **API Gateway instead of CloudFront.** I started with S3 and CloudFront, but AWS doesn't let new accounts
  use CloudFront until its support verifies them. For now nginx serves the files, so they load slower for
  someone far from the server.
- **Asking instead of webhooks.** The sandbox account is shared between everyone who does this test, and
  changing its webhook would affect the rest. So the API asks the gateway for the result.
- **Visa and Mastercard only,** the two that the test asks for.
- **Colombian phones only in the web app,** because the store delivers in Colombia. The API accepts any
  country.
- **An older endpoint for the documents to accept.** The gateway has a newer one, but its sandbox rejects it
  when a browser calls it.
- **One machine and one database.** Enough for a demo. A real store would need at least two of each.

With more time, I'd deploy from GitHub Actions with a temporary role instead of keys, send the logs to
CloudWatch, and add end-to-end tests with a real browser.
