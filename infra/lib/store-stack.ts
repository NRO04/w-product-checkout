import { CfnOutput, Stack, type StackProps } from "aws-cdk-lib";
import { SubnetType, Vpc } from "aws-cdk-lib/aws-ec2";
import type { Construct } from "constructs";
import { ApiServer } from "./api-server.ts";
import { StoreDatabase } from "./store-database.ts";
import { Website } from "./website.ts";

export interface StoreStackProps extends StackProps {
  /** Folder with the API, already built and with its dependencies. */
  apiPath: string;
  /** Folder with the web app, already built. */
  webPath: string;
  /** The browser sends the cards there. */
  paymentGatewayOrigin: string;
}

/** The whole store: CloudFront is the only way in, and the database has no way out. */
export class StoreStack extends Stack {
  constructor(scope: Construct, id: string, props: StoreStackProps) {
    super(scope, id, props);

    const vpc = new Vpc(this, "Vpc", {
      maxAzs: 2,
      // The API has a public IP to reach the payment gateway, because a NAT costs more than the rest.
      natGateways: 0,
      subnetConfiguration: [
        { name: "public", subnetType: SubnetType.PUBLIC, cidrMask: 24 },
        { name: "database", subnetType: SubnetType.PRIVATE_ISOLATED, cidrMask: 24 },
      ],
    });

    const { database, secret } = new StoreDatabase(this, "Database", { vpc });
    const api = new ApiServer(this, "Api", { vpc, codePath: props.apiPath, secret });
    database.connections.allowDefaultPortFrom(api.instance, "The API");
    // It creates the tables when it starts.
    api.instance.node.addDependency(
      database,
      ...vpc.publicSubnets.map((subnet) => subnet.internetConnectivityEstablished),
    );

    const { distribution } = new Website(this, "Website", {
      filesPath: props.webPath,
      api,
      paymentGatewayOrigin: props.paymentGatewayOrigin,
    });

    const url = `https://${distribution.distributionDomainName}`;
    new CfnOutput(this, "StoreUrl", { value: url });
    new CfnOutput(this, "ApiDocsUrl", { value: `${url}/docs` });
    new CfnOutput(this, "ApiInstanceId", { value: api.instance.instanceId });
  }
}
