import { DrizzleQueryError } from "drizzle-orm";
import { isDatabaseUnavailable } from "../is-database-unavailable";

const queryError = (cause?: Error) => new DrizzleQueryError("select 1", [], cause);
const withCode = (code: string) => Object.assign(new Error("failed"), { code });

describe("isDatabaseUnavailable", () => {
  it.each(["ECONNREFUSED", "ECONNRESET", "ETIMEDOUT", "57P03"])("recognizes %s", (code) => {
    expect(isDatabaseUnavailable(queryError(withCode(code)))).toBe(true);
  });

  it("ignores a query that the database rejected", () => {
    expect(isDatabaseUnavailable(queryError(withCode("23505")))).toBe(false);
  });

  it("ignores a query error without a cause", () => {
    expect(isDatabaseUnavailable(queryError())).toBe(false);
  });

  it("ignores connection errors that don't come from the database", () => {
    expect(isDatabaseUnavailable(withCode("ECONNREFUSED"))).toBe(false);
  });
});
