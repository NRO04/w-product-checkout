import { sql } from "drizzle-orm";
import { boolean, char, check, integer, pgTable, text } from "drizzle-orm/pg-core";
import { cents, timestamps, uuidv7Pk } from "./_shared/helpers";

export const productsTable = pgTable(
  "products",
  {
    id: uuidv7Pk(),
    sku: text().notNull().unique(),
    name: text().notNull(),
    description: text().notNull(),
    /** The first one is the cover. */
    imageUrls: text("image_urls").array().notNull(),
    priceInCents: cents("price_in_cents").notNull(),
    currency: char({ length: 3 }).notNull().default("COP"),
    stock: integer().notNull(),
    isActive: boolean("is_active").notNull().default(true),
    ...timestamps,
  },
  (table) => [
    check("products_price_in_cents_positive", sql`${table.priceInCents} > 0`),
    check("products_image_urls_not_empty", sql`cardinality(${table.imageUrls}) > 0`),
    check("products_stock_not_negative", sql`${table.stock} >= 0`),
  ],
);

export type ProductRow = typeof productsTable.$inferSelect;
export type NewProductRow = typeof productsTable.$inferInsert;
