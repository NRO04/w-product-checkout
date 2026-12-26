import { char, pgEnum, pgTable, text } from "drizzle-orm/pg-core";
import { DeliveryStatus } from "../../transactions/domain/delivery";
import { timestamps, uuidFk, uuidv7Pk } from "./_shared/helpers";
import { transactionsTable } from "./transactions.table";

export const deliveryStatusEnum = pgEnum("delivery_status", DeliveryStatus);

export const deliveriesTable = pgTable("deliveries", {
  id: uuidv7Pk(),
  transactionId: uuidFk("transaction_id")
    .notNull()
    .unique()
    .references(() => transactionsTable.id, { onDelete: "restrict" }),
  status: deliveryStatusEnum().notNull().default(DeliveryStatus.PENDING),
  recipientName: text("recipient_name").notNull(),
  phoneNumber: text("phone_number").notNull(),
  addressLine1: text("address_line_1").notNull(),
  addressLine2: text("address_line_2"),
  city: text().notNull(),
  region: text().notNull(),
  country: char({ length: 2 }).notNull().default("CO"),
  postalCode: text("postal_code"),
  notes: text(),
  ...timestamps,
});

export type DeliveryRow = typeof deliveriesTable.$inferSelect;
export type NewDeliveryRow = typeof deliveriesTable.$inferInsert;
