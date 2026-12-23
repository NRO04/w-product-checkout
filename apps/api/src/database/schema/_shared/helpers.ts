import { sql } from "drizzle-orm";
import { bigint, timestamp, uuid } from "drizzle-orm/pg-core";

// UUID v7 helpers ---

/**
 * Primary key column using UUID v7
 *
 * @remarks
 * ID generation happens in Postgres, with the native `uuidv7()` function.
 * It requires PostgreSQL 18 or later.
 *
 * @example
 * ```ts
 * export const users = pgTable('users', {
 *   id: uuidv7Pk(),
 *   email: varchar('email', { length: 255 }).notNull(),
 * });
 * ```
 * @author Nicolas Rengifo
 */
export const uuidv7Pk = () =>
  uuid()
    .primaryKey()
    .default(sql`uuidv7()`);

/**
 * UUID column without a default value, intended for foreign keys.
 *
 * Uses Postgres' native `uuid` type. The caller is responsible for
 * providing the value, typically via `.references(...)`.
 *
 * @param name - SQL column name (e.g. `'user_id'`, `'org_id'`).
 *
 * @example
 * ```ts
 * userId: uuidFk('user_id')
 *   .notNull()
 *   .references(() => users.id, { onDelete: 'cascade' }),
 * ```
 * @author Nicolas Rengifo
 */
export const uuidFk = (name: string) => uuid(name);

// money ---

/**
 * Amount of money in cents.
 *
 * @param name - SQL column name (e.g. `'price_in_cents'`).
 *
 * @remarks
 * Stored as `bigint` because `integer` stops at about 21 million pesos.
 * It is read as a `number`, which is exact up to 2^53.
 * @author Nicolas Rengifo
 */
export const cents = (name: string) => bigint(name, { mode: "number" });

// timestamps ---

/**
 * Timestamp with timezone.
 *
 * @param name - SQL column name.
 * @author Nicolas Rengifo
 */
export const timestamptz = (name: string) => timestamp(name, { withTimezone: true });

/**
 * Timestamp with timezone, NOT NULL, defaulting to `now()`.
 *
 * Project convention: every date column stores timezone information
 * (`timestamptz`) to avoid ambiguity across regions and clients.
 *
 * @param name - SQL column name.
 *
 * @remarks
 * For standard `created_at` / `updated_at` pairs, prefer the
 * {@link timestamps} spread instead of declaring them individually.
 * @author Nicolas Rengifo
 */
export const tsNow = (name: string) => timestamptz(name).notNull().defaultNow();

/**
 * Timestamp column that updates automatically on every UPDATE issued
 * through the Drizzle client.
 *
 * @param name - SQL column name.
 *
 * @remarks
 * The auto-update only fires when the UPDATE is routed through
 * Drizzle. UPDATEs executed directly in SQL (migrations, maintenance
 * scripts, psql sessions) will NOT touch this column.
 *
 * If a stronger guarantee is required, add a `BEFORE UPDATE` trigger
 * on the corresponding table.
 *
 * @author Nicolas Rengifo
 */
export const tsUpdated = (name: string) =>
  timestamptz(name)
    .notNull()
    .defaultNow()
    .$onUpdate(() => sql`now()`);

/**
 * Standard audit timestamps to spread into table definitions.
 *
 * Includes `created_at` and `updated_at`.
 *
 * @example
 * ```ts
 * export const users = pgTable('users', {
 *   id: uuidv7Pk(),
 *   email: varchar('email', { length: 255 }).notNull(),
 *   ...timestamps,
 * });
 * ```
 * @author Nicolas Rengifo
 */
export const timestamps = {
  createdAt: tsNow("created_at"),
  updatedAt: tsUpdated("updated_at"),
} as const;
