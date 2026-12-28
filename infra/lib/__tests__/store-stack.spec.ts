import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { App } from "aws-cdk-lib";
import { Match, Template } from "aws-cdk-lib/assertions";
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

  it("only lets CloudFront reach the API, and the API reach the database", () => {
    const groups = Object.values(template.findResources("AWS::EC2::SecurityGroup"));
    const rules = Object.values(template.findResources("AWS::EC2::SecurityGroupIngress"));

    expect(groups.flatMap(({ Properties }) => Properties.SecurityGroupIngress ?? [])).toEqual([]);
    expect(rules.map(({ Properties }) => Properties)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ FromPort: 3000, SourcePrefixListId: expect.any(String) }),
        expect.objectContaining({ SourceSecurityGroupId: expect.any(Object) }),
      ]),
    );
    expect(rules).toHaveLength(2);
  });

  it("keeps the files of the web app private", () => {
    template.allResourcesProperties("AWS::S3::Bucket", {
      PublicAccessBlockConfiguration: { BlockPublicAcls: true, RestrictPublicBuckets: true },
    });
  });

  it("only serves over HTTPS, and sends the API requests to the API without caching", () => {
    template.hasResourceProperties("AWS::CloudFront::Distribution", {
      DistributionConfig: {
        DefaultCacheBehavior: { ViewerProtocolPolicy: "redirect-to-https" },
        CacheBehaviors: Match.arrayWith([
          Match.objectLike({ PathPattern: "/v1/*", ViewerProtocolPolicy: "https-only" }),
        ]),
      },
    });
  });

  it("only lets the page connect to itself and to the payment gateway", () => {
    template.hasResourceProperties("AWS::CloudFront::ResponseHeadersPolicy", {
      ResponseHeadersPolicyConfig: {
        SecurityHeadersConfig: {
          ContentSecurityPolicy: {
            ContentSecurityPolicy: Match.stringLikeRegexp(
              "connect-src 'self' https://gateway\\.test;",
            ),
          },
        },
      },
    });
  });

  it("waits for the API to respond before using a new machine", () => {
    template.hasResource("AWS::EC2::Instance", {
      CreationPolicy: { ResourceSignal: { Count: 1 } },
    });
  });
});
