import { proxyConfig } from "../proxy.config";

describe("proxyConfig", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = {};
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it("reads how many proxies there are", () => {
    process.env.TRUSTED_PROXIES = "2";

    expect(proxyConfig()).toEqual({ trustedProxies: 2 });
  });

  it("trusts none when the variable is missing", () => {
    expect(proxyConfig()).toEqual({ trustedProxies: 0 });
  });

  it.each(["", "true", "-1", "1.5"])("rejects %j", (value) => {
    process.env.TRUSTED_PROXIES = value;

    expect(() => proxyConfig()).toThrow("TRUSTED_PROXIES");
  });
});
