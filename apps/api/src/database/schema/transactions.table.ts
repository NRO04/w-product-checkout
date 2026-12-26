import { sql } from "drizzle-orm";
import { char, check, index, integer, pgEnum, pgTable, text, uuid } from "drizzle-orm/pg-core";
import { TransactionStatus } from "../../transactions/domain/transaction";
import { cents, timestamps, timestamptz, uuidFk, uuidv7Pk } from "./_shared/helpers";
import { customersTable } from "./customers.table";
import { productsTable } from "./products.table";

export const transactionStatusEnum = pgEnum("transaction_status", TransactionStatus);

export const transactionsTable = pgTable(
  "transactions",
  {
    id: uuidv7Pk(),
    customerId: uuidFk("customer_id")
      .notNull()
      .references(() => customersTable.id, { onDelete: "restrict" }),
    productId: uuidFk("product_id")
      .notNull()
      .references(() => productsTable.id, { onDelete: "restrict" }),
    idempotencyKey: uuid("idempotency_key").notNull().unique(),
    requestHash: text("request_hash").notNull(),
    reference: text().notNull().unique(),
    gatewayTransactionId: text("gateway_transaction_id").unique(),
    status: transactionStatusEnum().notNull().default(TransactionStatus.PENDING),
    statusReason: text("status_reason"),
    quantity: integer().notNull(),
    currency: char({ length: 3 }).notNull(),
    unitPriceInCents: cents("unit_price_in_cents").notNull(),
    baseFeeInCents: cents("base_fee_in_cents").notNull(),
    deliveryFeeInCents: cents("delivery_fee_in_cents").notNull(),
    totalAmountInCents: cents("total_amount_in_cents").notNull(),
    installments: integer().notNull().default(1),
    cardBrand: text("card_brand").notNull(),
    cardLastFour: text("card_last_four").notNull(),
    finalizedAt: timestamptz("finalized_at"),
    ...timestamps,
  },
  (table) => [
    index("transactions_customer_id_idx").on(table.customerId),
    index("transactions_product_id_idx").on(table.productId),
    index("transactions_pending_idx")
      .on(table.id)
      .where(sql`${table.status} = 'PENDING'`),
    check("transactions_quantity_positive", sql`${table.quantity} > 0`),
    check("transactions_installments_positive", sql`${table.installments} > 0`),
    check(
      "transactions_amounts_not_negative",
      sql`${table.unitPriceInCents} >= 0 and ${table.baseFeeInCents} >= 0 and ${table.deliveryFeeInCents} >= 0`,
    ),
    check(
      "transactions_total_amount_matches",
      sql`${table.totalAmountInCents} = ${table.unitPriceInCents} * ${table.quantity} + ${table.baseFeeInCents} + ${table.deliveryFeeInCents}`,
    ),
    // Rejects a full card number.
    check("transactions_card_last_four_digits", sql`${table.cardLastFour} ~ '^[0-9]{4}$'`),
  ],
);

export type TransactionRow = typeof transactionsTable.$inferSelect;
export type NewTransactionRow = typeof transactionsTable.$inferInsert;
