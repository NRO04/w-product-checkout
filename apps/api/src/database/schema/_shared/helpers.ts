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
 * @param name - SQL column name.
 *
 * @author Nicolas Rengifo
 */
export const tsNow = (name: string) => timestamptz(name).notNull().defaultNow();

/**
 * Timestamp that changes on every update made with Drizzle.
 *
 * @param name - SQL column name.
 *
 * @remarks
 * Updates written in plain SQL don't change it.
 *
 * @author Nicolas Rengifo
 */
export const tsUpdated = (name: string) =>
  timestamptz(name)
    .notNull()
    .defaultNow()
    .$onUpdate(() => sql`now()`);

/**
 * The `created_at` and `updated_at` columns of a table.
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
