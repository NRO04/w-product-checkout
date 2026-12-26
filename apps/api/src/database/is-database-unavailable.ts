import { DrizzleQueryError } from "drizzle-orm";

const UNAVAILABLE_CODES = new Set([
  "ECONNREFUSED",
  "ECONNRESET",
  "ETIMEDOUT",
  "ENOTFOUND",
  "EAI_AGAIN",
  "EHOSTUNREACH",
  // Postgres has too many connections, is stopping, or is starting.
  "53300",
  "57P01",
  "57P03",
]);

/** The driver doesn't give a code to these errors. */
const UNAVAILABLE_MESSAGE = /^(Connection terminated|timeout exceeded when trying to connect)/;

/**
 * Checks if something failed because the database can't be reached.
 *
 * @remarks
 * Drizzle wraps the errors of a query, but not the ones that happen when a transaction starts.
 *
 * @param error - Anything that was thrown.
 * @returns `true` only for connection problems, not for invalid queries.
 * @author Nicolas Rengifo
 */
export function isDatabaseUnavailable(error: unknown): boolean {
  const cause = error instanceof DrizzleQueryError ? error.cause : error;

  if (!(cause instanceof Error)) return false;

  const { code } = cause as { code?: string };

  return (
    (code !== undefined && UNAVAILABLE_CODES.has(code)) || UNAVAILABLE_MESSAGE.test(cause.message)
  );
}
