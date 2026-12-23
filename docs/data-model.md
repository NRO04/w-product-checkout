# Data model

The API stores its data in PostgreSQL. Four tables cover the checkout: a customer buys some
units of one product, pays for them, and receives a delivery.

```mermaid
erDiagram
    customers ||--o{ transactions : makes
    products ||--o{ transactions : "is bought in"
    transactions ||--|| deliveries : "is shipped by"

    products {
        uuid id PK
        text sku UK
        text name
        text description
        text image_url
        bigint price_in_cents "greater than 0"
        char(3) currency "COP by default"
        integer stock "never below 0"
        boolean is_active
        timestamptz created_at
        timestamptz updated_at
    }

    customers {
        uuid id PK
        text full_name
        text email UK "lowercase"
        text phone_number "with country code"
        text legal_id_type "optional"
        text legal_id "optional"
        timestamptz created_at
        timestamptz updated_at
    }

    transactions {
        uuid id PK
        uuid customer_id FK
        uuid product_id FK
        uuid idempotency_key UK
        text reference UK
        text gateway_transaction_id UK "null until charged"
        enum status "PENDING by default"
        text status_reason "optional"
        integer quantity "greater than 0"
        char(3) currency
        bigint unit_price_in_cents
        bigint base_fee_in_cents
        bigint delivery_fee_in_cents
        bigint total_amount_in_cents
        integer installments "1 by default"
        text card_brand
        text card_last_four
        timestamptz finalized_at "null while pending"
        timestamptz created_at
        timestamptz updated_at
    }

    deliveries {
        uuid id PK
        uuid transaction_id FK, UK
        enum status "PENDING by default"
        text recipient_name
        text phone_number
        text address_line_1
        text address_line_2 "optional"
        text city
        text region
        char(2) country "CO by default"
        text postal_code "optional"
        text notes "optional"
        timestamptz created_at
        timestamptz updated_at
    }
```

## Statuses

| Table          | Values                                               |
| -------------- | ---------------------------------------------------- |
| `transactions` | `PENDING`, `APPROVED`, `DECLINED`, `VOIDED`, `ERROR` |
| `deliveries`   | `PENDING`, `CONFIRMED`, `CANCELLED`                  |

A delivery is created together with its transaction, because the address arrives in the same
request. It becomes `CONFIRMED` when the payment is approved and `CANCELLED` when it fails.

## Decisions

### A transaction is both the order and the payment

The checkout sells one product at a time, so an order never has more than one line or more than
one payment. A cart would need a table of items, and retrying a payment would need a table of
payment attempts.

### Stock lives in the product

There is a single warehouse, so a separate inventory table would only add a join.

### Units are held while the payment is pending

Creating a transaction takes its units out of `stock` right away, like a cinema seat that is held
while you pay. If the payment is approved, they are sold. If it fails, they go back to `stock`.
Nobody is charged for a product that ran out in the meantime.

- **Taking units:** a conditional update subtracts them only when enough are left, in the same
  database transaction that inserts the `PENDING` row. The check on `stock` is the last line of
  defense against overselling.
- **Giving them back:** it happens in the same database transaction that moves the row out of
  `PENDING`. That move can happen only once, so a repeated notification from the payment gateway
  can't return the units twice.
- **No lock during the payment:** locking the product row until the gateway answers would keep a
  database connection busy for seconds and make every other buyer of that product wait. The
  conditional update locks the row only for an instant.

The cost is that a payment that never finishes keeps its units held until the API checks it again.

### Money is stored in cents, as integers

Floating-point numbers can't represent every amount exactly. The columns are `bigint` because
`integer` stops at about 21 million pesos.

### Amounts are copied into the transaction

The unit price and both fees are saved as they were at the time of purchase, so later price
changes don't alter past sales. The server calculates them and never accepts an amount from the
client. A check keeps the total equal to `unit price × quantity + base fee + delivery fee`.

### Card data is never stored

The browser exchanges the card for a token directly with the payment gateway. Only the brand and
the last four digits reach the database, to show them in the result.

### Paying twice by accident is not possible

The client sends an `idempotency_key` with each payment attempt. If the same key arrives again,
the API returns the existing transaction instead of creating another one. `reference` identifies
the purchase in the payment gateway, which also rejects repeated values.

### Customers are identified by email

There are no accounts, so a returning customer is matched by email. Because anyone can type
someone else's address, the API never sends stored customer data back to the client.

### Identifiers are UUIDv7

They can't be guessed by counting, unlike sequential numbers, and they still sort by creation
time, which keeps indexes compact.

### Foreign keys are indexed and protected

PostgreSQL doesn't index foreign keys on its own, so `customer_id` and `product_id` have their
own indexes. Customers and products with transactions can't be deleted; a product is hidden with
`is_active` instead.
