import { sql } from "drizzle-orm";
import { check, pgTable, text } from "drizzle-orm/pg-core";
import { timestamps, uuidv7Pk } from "./_shared/helpers";

export const customersTable = pgTable(
  "customers",
  {
    id: uuidv7Pk(),
    fullName: text("full_name").notNull(),
    email: text().notNull().unique(),
    phoneNumber: text("phone_number").notNull(),
    legalIdType: text("legal_id_type"),
    legalId: text("legal_id"),
    ...timestamps,
  },
  (table) => [check("customers_email_lowercase", sql`${table.email} = lower(${table.email})`)],
);

export type CustomerRow = typeof customersTable.$inferSelect;
export type NewCustomerRow = typeof customersTable.$inferInsert;
