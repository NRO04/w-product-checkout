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
        text[] image_urls "the first one is the cover"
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
        text request_hash "SHA-256 of the purchase"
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

### Transactions

I thought about splitting this into orders and payments. The checkout sells one product at a
time, so an order would always have one line and one payment, and I kept both in `transactions`.
The buyer can still choose how many units they want, which is why there's a `quantity`.

With a cart I'd add an items table, and to let someone retry a failed payment I'd add a table for
the attempts.

### Stock

Stock is a column in `products`. A separate inventory table makes sense with several warehouses,
and here there's only one.

I take the units out of stock when the transaction is created, while it's still `PENDING`. It
works like a cinema seat: it's held for you while you pay. If the payment is approved there's
nothing else to do, and if it fails the units go back. Taking them only after the approval would
be simpler, but two people could pay for the last unit.

The update subtracts the units only if there are enough left, and it runs in the same database
transaction that creates the row. Returning them works the same way, together with the change of
status. A transaction leaves `PENDING` only once, so a repeated notification can't return the
units twice.

I also considered locking the product row, but the lock would have to last until the payment
gateway answers, and everyone else buying that product would be stuck waiting.

The downside is that a pending payment keeps its units held. A job checks the ones older than 2
minutes, so the units go back even if the customer leaves. Only a payment that never finishes in the
gateway keeps them, because it could still be approved.

### Money

Amounts are integers in cents, to avoid rounding errors. I used `bigint` because `integer` stops
at about 21 million pesos, and a few units of an expensive product can go over that.

The unit price and both fees are copied into the transaction, so changing a price later doesn't
change past sales. The API calculates them. The client only shows them, because otherwise anyone
could edit the request and pay less.

The database also checks that the total is `unit price × quantity + base fee + delivery fee`.

### Card data

The card never goes through the API. The browser sends it to the payment gateway and gets a token
back, and that token is what the API uses to charge. I only store the brand and the last four
digits, to show something like "Visa ending in 4242" in the result.

### Duplicate payments

Every payment attempt comes with an `idempotency_key`. If the same key arrives twice, for example
because of a double click, the API returns the transaction it already has.

`request_hash` summarizes what was bought. If a key arrives again with a different purchase, the
hashes don't match and the API rejects it, instead of returning a transaction that isn't the one the
customer asked for. I store a hash because comparing is all it's for, and the data is already in the
other columns.

`reference` is a different thing: it's how the payment gateway knows the purchase, and it's also
unique on their side.

### Customers

There's no login, so I use the email to know if a customer already exists. Since anyone can type
someone else's email, the API never returns the data it has saved for a customer.

### Deliveries

The address belongs to the delivery and not to the customer, because the same person can send
things to different places.

I considered storing the customer here too, with a composite foreign key to the transaction. It
would repeat something the transaction already knows, so `transaction_id` is enough.

It doesn't have its own repository. A delivery is created with its transaction and only changes with
the payment, so the transactions repository saves both. If it had more steps later, like being
shipped or delivered, I'd give it its own.

`GET /api/v1/transactions/:id/delivery` returns its status, but not the address, because there's no login
to know who is asking. For the same reason, there's no way to list the deliveries of a customer:
anyone could type someone else's email. It only reads what's saved: asking the gateway about the
payment is the job of `GET /api/v1/transactions/:id`.

### Keys and indexes

IDs are UUIDv7. They can't be guessed like a sequential number, and they still sort by creation
time.

`customer_id` and `product_id` are indexed, but not unique together, since a customer can buy the
same product more than once.

The pending transactions have a partial index, because the job looks for them every minute and they're
only a few of all the rows.

Customers and products with transactions can't be deleted. To stop selling a product, I set
`is_active` to false.
