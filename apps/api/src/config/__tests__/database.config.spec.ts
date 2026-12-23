import { databaseConfig } from "../database.config";

describe("databaseConfig", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = {};
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it.each(["postgres://user:pass@localhost:5432/db", "postgresql://user:pass@localhost:5432/db"])(
    "returns the database url: %s",
    (url) => {
      process.env.DATABASE_URL = url;

      expect(databaseConfig()).toEqual({ url });
    },
  );

  it("fails when the url is missing", () => {
    expect(() => databaseConfig()).toThrow("DATABASE_URL");
  });

  it("rejects a database other than postgres", () => {
    process.env.DATABASE_URL = "mysql://user:pass@localhost:3306/db";

    expect(() => databaseConfig()).toThrow("DATABASE_URL");
  });
});
