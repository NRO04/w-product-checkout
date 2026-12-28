import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { App } from "aws-cdk-lib";
import { Template } from "aws-cdk-lib/assertions";
import { StoreStack } from "../store-stack.ts";

/** A folder like the ones that the builds create. */
function createBuild(): string {
  const path = mkdtempSync(join(tmpdir(), "build-"));
  mkdirSync(join(path, "assets"));
  writeFileSync(join(path, "index.html"), "");
  writeFileSync(join(path, "assets", "index-1.js"), "");

  return path;
}

describe("StoreStack", () => {
  const stack = new StoreStack(new App(), "Test", {
    env: { account: "123456789012", region: "us-east-1" },
    apiPath: createBuild(),
    webPath: createBuild(),
    paymentGatewayOrigin: "https://gateway.test",
  });
  const template = Template.fromStack(stack);

  it("keeps the database private and encrypted", () => {
    template.hasResourceProperties("AWS::RDS::DBInstance", {
      PubliclyAccessible: false,
      StorageEncrypted: true,
    });
  });

  it("creates a password that has symbols, but only the ones that are safe in a URL", () => {
    const [secret] = Object.values(template.findResources("AWS::SecretsManager::Secret"));
    const { ExcludeCharacters } = secret.Properties.GenerateSecretString;
    const symbols = "!\"#$%&'()*+,-./:;<=>?@[\\]^_`{|}~".split("");
    const allowed = symbols.filter((symbol) => !ExcludeCharacters.includes(symbol));

    expect(allowed).toEqual(["-", ".", "_", "~"]);
    expect(encodeURIComponent(allowed.join(""))).toBe(allowed.join(""));
  });

  it("only lets API Gateway reach the server, and the server reach the database", () => {
    const groups = Object.values(template.findResources("AWS::EC2::SecurityGroup"));
    const rules = Object.values(template.findResources("AWS::EC2::SecurityGroupIngress"));

    // These would be the ones open to an IP.
    expect(groups.flatMap(({ Properties }) => Properties.SecurityGroupIngress ?? [])).toEqual([]);
    expect(rules).toHaveLength(2);
    for (const { Properties } of rules) {
      expect(Properties.SourceSecurityGroupId).toEqual(expect.any(Object));
    }
  });

  it("tells the server the real IP of the client", () => {
    template.hasResourceProperties("AWS::ApiGatewayV2::Integration", {
      ConnectionType: "VPC_LINK",
      RequestParameters: { "overwrite:header.X-Client-Ip": "$context.identity.sourceIp" },
    });
  });

  it("only lets the page connect to itself and to the payment gateway", () => {
    const [{ Properties }] = Object.values(template.findResources("AWS::EC2::Instance"));

    expect(JSON.stringify(Properties.UserData)).toContain(
      "connect-src 'self' https://gateway.test;",
    );
  });

  it("answers over IPv4 and IPv6, because `localhost` can be any of them", () => {
    const [{ Properties }] = Object.values(template.findResources("AWS::EC2::Instance"));
    const userData = JSON.stringify(Properties.UserData);

    expect(userData).toContain("listen 80 default_server;");
    expect(userData).toContain("listen [::]:80 default_server;");
  });

  it("waits for a new machine to respond before using it", () => {
    template.hasResource("AWS::EC2::Instance", {
      CreationPolicy: { ResourceSignal: { Count: 1 } },
    });
  });
});
