import { reconciliationConfig } from "../reconciliation.config";

describe("reconciliationConfig", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = {};
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it.each([
    { value: "true", isEnabled: true },
    { value: "false", isEnabled: false },
  ])("reads $value", ({ value, isEnabled }) => {
    process.env.RECONCILIATION_ENABLED = value;

    expect(reconciliationConfig()).toEqual({ isEnabled });
  });

  it("is enabled when the variable is missing", () => {
    expect(reconciliationConfig()).toEqual({ isEnabled: true });
  });

  it.each(["", "maybe"])("rejects %j", (value) => {
    process.env.RECONCILIATION_ENABLED = value;

    expect(() => reconciliationConfig()).toThrow("RECONCILIATION_ENABLED");
  });
});
