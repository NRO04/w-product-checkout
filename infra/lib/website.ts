import { Duration, RemovalPolicy } from "aws-cdk-lib";
import {
  AllowedMethods,
  type BehaviorOptions,
  CachePolicy,
  Distribution,
  Function as CloudFrontFunction,
  FunctionCode,
  FunctionEventType,
  FunctionRuntime,
  HeadersFrameOption,
  HeadersReferrerPolicy,
  HttpVersion,
  OriginProtocolPolicy,
  OriginRequestPolicy,
  ResponseHeadersPolicy,
  ViewerProtocolPolicy,
} from "aws-cdk-lib/aws-cloudfront";
import { HttpOrigin, S3BucketOrigin } from "aws-cdk-lib/aws-cloudfront-origins";
import { BlockPublicAccess, Bucket, BucketEncryption } from "aws-cdk-lib/aws-s3";
import { BucketDeployment, CacheControl, Source } from "aws-cdk-lib/aws-s3-deployment";
import { Construct } from "constructs";
import type { ApiServer } from "./api-server.ts";

interface WebsiteProps {
  /** Folder with the web app, already built. */
  filesPath: string;
  api: ApiServer;
  /** The browser sends the cards there. */
  paymentGatewayOrigin: string;
}

/** The web app and the API in the same address, with HTTPS. */
export class Website extends Construct {
  readonly distribution: Distribution;

  constructor(
    scope: Construct,
    id: string,
    { filesPath, api, paymentGatewayOrigin }: WebsiteProps,
  ) {
    super(scope, id);

    const bucket = new Bucket(this, "Files", {
      blockPublicAccess: BlockPublicAccess.BLOCK_ALL,
      encryption: BucketEncryption.S3_MANAGED,
      enforceSSL: true,
      removalPolicy: RemovalPolicy.DESTROY,
      autoDeleteObjects: true,
    });

    const toApi: BehaviorOptions = {
      origin: new HttpOrigin(api.instance.instancePublicDnsName, {
        protocolPolicy: OriginProtocolPolicy.HTTP_ONLY,
        httpPort: api.port,
        // Longer than what the payment gateway can take.
        readTimeout: Duration.seconds(60),
      }),
      viewerProtocolPolicy: ViewerProtocolPolicy.HTTPS_ONLY,
      allowedMethods: AllowedMethods.ALLOW_ALL,
      cachePolicy: CachePolicy.CACHING_DISABLED,
      originRequestPolicy: OriginRequestPolicy.ALL_VIEWER_EXCEPT_HOST_HEADER,
    };

    this.distribution = new Distribution(this, "Distribution", {
      comment: "Ritmo",
      httpVersion: HttpVersion.HTTP2_AND_3,
      defaultRootObject: "index.html",
      defaultBehavior: {
        origin: S3BucketOrigin.withOriginAccessControl(bucket),
        viewerProtocolPolicy: ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
        responseHeadersPolicy: this.createSecurityHeaders(paymentGatewayOrigin),
        functionAssociations: [
          { eventType: FunctionEventType.VIEWER_REQUEST, function: this.createPageRewrite() },
        ],
      },
      additionalBehaviors: { "/v1/*": toApi, "/docs*": toApi, "/health": toApi },
    });

    const assets = new BucketDeployment(this, "Assets", {
      sources: [Source.asset(filesPath, { exclude: ["*", "!assets", "!assets/**"] })],
      destinationBucket: bucket,
      // Their names change with their content. The old ones stay for the pages that are open.
      cacheControl: [CacheControl.maxAge(Duration.days(365)), CacheControl.immutable()],
      prune: false,
    });
    const pages = new BucketDeployment(this, "Pages", {
      sources: [Source.asset(filesPath, { exclude: ["assets", "assets/**"] })],
      destinationBucket: bucket,
      cacheControl: [CacheControl.noCache()],
      prune: false,
      distribution: this.distribution,
    });
    // The new page needs its files.
    pages.node.addDependency(assets);
  }

  /** The routes of the app aren't files, so all of them open the same page. */
  private createPageRewrite(): CloudFrontFunction {
    return new CloudFrontFunction(this, "PageRewrite", {
      runtime: FunctionRuntime.JS_2_0,
      code: FunctionCode.fromInline(`
function handler(event) {
  var request = event.request;
  if (!request.uri.includes(".")) request.uri = "/index.html";
  return request;
}`),
    });
  }

  private createSecurityHeaders(paymentGatewayOrigin: string): ResponseHeadersPolicy {
    const contentSecurityPolicy = [
      "default-src 'none'",
      "script-src 'self'",
      "style-src 'self' https://fonts.googleapis.com",
      "font-src https://fonts.gstatic.com",
      "img-src 'self' data:",
      `connect-src 'self' ${paymentGatewayOrigin}`,
      "base-uri 'none'",
      "form-action 'self'",
      "frame-ancestors 'none'",
    ].join("; ");

    return new ResponseHeadersPolicy(this, "SecurityHeaders", {
      securityHeadersBehavior: {
        contentSecurityPolicy: { contentSecurityPolicy, override: true },
        contentTypeOptions: { override: true },
        frameOptions: { frameOption: HeadersFrameOption.DENY, override: true },
        referrerPolicy: {
          referrerPolicy: HeadersReferrerPolicy.STRICT_ORIGIN_WHEN_CROSS_ORIGIN,
          override: true,
        },
        strictTransportSecurity: {
          accessControlMaxAge: Duration.days(730),
          includeSubdomains: true,
          override: true,
        },
      },
      customHeadersBehavior: {
        customHeaders: [
          {
            header: "Permissions-Policy",
            value: "camera=(), geolocation=(), microphone=()",
            override: true,
          },
        ],
      },
    });
  }
}
