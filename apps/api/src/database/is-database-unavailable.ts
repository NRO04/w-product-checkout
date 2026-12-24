import { DrizzleQueryError } from "drizzle-orm";

const UNAVAILABLE_CODES = new Set(["ECONNREFUSED", "ECONNRESET", "ETIMEDOUT", "57P03"]);

export function isDatabaseUnavailable(error: unknown): boolean {
  if (!(error instanceof DrizzleQueryError)) return false;

  const cause = error.cause as { code?: string } | undefined;
  return cause?.code !== undefined && UNAVAILABLE_CODES.has(cause.code);
}
