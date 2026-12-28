import { HttpApi, MappingValue, ParameterMapping, VpcLink } from "aws-cdk-lib/aws-apigatewayv2";
import { HttpServiceDiscoveryIntegration } from "aws-cdk-lib/aws-apigatewayv2-integrations";
import { type IVpc, SecurityGroup, SubnetType } from "aws-cdk-lib/aws-ec2";
import { HttpNamespace } from "aws-cdk-lib/aws-servicediscovery";
import { Construct } from "constructs";
import type { StoreServer } from "./store-server.ts";

interface HttpsEndpointProps {
  vpc: IVpc;
  server: StoreServer;
}

/** The address of the store, with HTTPS. It reaches the server from inside the network. */
export class HttpsEndpoint extends Construct {
  readonly url: string;

  constructor(scope: Construct, id: string, { vpc, server }: HttpsEndpointProps) {
    super(scope, id);

    const securityGroup = new SecurityGroup(this, "SecurityGroup", {
      vpc,
      description: "API Gateway inside the network",
    });
    server.instance.connections.allowFrom(securityGroup, server.port, "API Gateway");

    const vpcLink = new VpcLink(this, "VpcLink", {
      vpc,
      subnets: { subnetType: SubnetType.PUBLIC },
      securityGroups: [securityGroup],
    });

    // How API Gateway finds the machine, because its IP changes with each version.
    const service = new HttpNamespace(this, "Namespace", { name: "ritmo" }).createService("Server");
    service.registerNonIpInstance("Instance", {
      customAttributes: {
        AWS_INSTANCE_IPV4: server.instance.instancePrivateIp,
        AWS_INSTANCE_PORT: server.port.toString(),
      },
    });

    const api = new HttpApi(this, "Api", {
      apiName: "Ritmo",
      defaultIntegration: new HttpServiceDiscoveryIntegration("Server", service, {
        vpcLink,
        parameterMapping: new ParameterMapping().overwriteHeader(
          "X-Client-Ip",
          MappingValue.contextVariable("identity.sourceIp"),
        ),
      }),
    });
    this.url = api.apiEndpoint;
  }
}
