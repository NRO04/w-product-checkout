import { DrizzleQueryError } from "drizzle-orm";

const UNAVAILABLE_CODES = new Set(["ECONNREFUSED", "ECONNRESET", "ETIMEDOUT", "57P03"]);

/**
 * Checks if a query failed because the database can't be reached.
 *
 * @param error - Anything that was thrown.
 * @returns `true` only for connection problems, not for invalid queries.
 * @author Nicolas Rengifo
 */
export function isDatabaseUnavailable(error: unknown): boolean {
  if (!(error instanceof DrizzleQueryError)) return false;

  const cause = error.cause as { code?: string } | undefined;
  return cause?.code !== undefined && UNAVAILABLE_CODES.has(cause.code);
}
