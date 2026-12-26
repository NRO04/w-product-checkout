import { DrizzleQueryError } from "drizzle-orm";
import { isDatabaseUnavailable } from "../is-database-unavailable";

const queryError = (cause?: Error) => new DrizzleQueryError("select 1", [], cause);
const withCode = (code: string) => Object.assign(new Error("failed"), { code });

describe("isDatabaseUnavailable", () => {
  it.each([
    "ECONNREFUSED",
    "ECONNRESET",
    "ETIMEDOUT",
    "ENOTFOUND",
    "EAI_AGAIN",
    "EHOSTUNREACH",
    "53300",
    "57P01",
    "57P03",
  ])("recognizes %s, in a query or when a transaction starts", (code) => {
    expect(isDatabaseUnavailable(queryError(withCode(code)))).toBe(true);
    expect(isDatabaseUnavailable(withCode(code))).toBe(true);
  });

  it.each([
    "Connection terminated due to connection timeout",
    "Connection terminated unexpectedly",
    "timeout exceeded when trying to connect",
  ])("recognizes the error without a code: %s", (message) => {
    expect(isDatabaseUnavailable(queryError(new Error(message)))).toBe(true);
    expect(isDatabaseUnavailable(new Error(message))).toBe(true);
  });

  it("ignores a query that the database rejected", () => {
    expect(isDatabaseUnavailable(queryError(withCode("23505")))).toBe(false);
  });

  it("ignores a query error without a cause", () => {
    expect(isDatabaseUnavailable(queryError())).toBe(false);
  });

  it("ignores connection errors that don't come from the database", () => {
    const fetchError = new TypeError("fetch failed", { cause: withCode("ECONNREFUSED") });

    expect(isDatabaseUnavailable(fetchError)).toBe(false);
  });

  it.each([undefined, null, "ECONNREFUSED", new Error("Something else")])("ignores %s", (error) => {
    expect(isDatabaseUnavailable(error)).toBe(false);
  });
});
