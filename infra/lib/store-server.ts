import { Duration, Stack } from "aws-cdk-lib";
import {
  AmazonLinuxCpuType,
  Instance,
  InstanceClass,
  InstanceSize,
  InstanceType,
  type IVpc,
  MachineImage,
  Port,
  SecurityGroup,
  UserData,
} from "aws-cdk-lib/aws-ec2";
import { ManagedPolicy, PolicyStatement, Role, ServicePrincipal } from "aws-cdk-lib/aws-iam";
import { Asset } from "aws-cdk-lib/aws-s3-assets";
import type { ISecret } from "aws-cdk-lib/aws-secretsmanager";
import { Construct } from "constructs";
import { API_PARAMETERS_PATH } from "./api-parameters.ts";
import { createNginxConfig, WEB_PATH } from "./nginx-config.ts";

const API_PORT = 3000;
const API_PATH = "/opt/api";
const ENV_FILE = "/etc/api.env";
const DATABASE_CA = "/etc/pki/rds.pem";

interface StoreServerProps {
  vpc: IVpc;
  /** Folder with the API, already built and with its dependencies. */
  apiPath: string;
  /** Folder with the web app, already built. */
  webPath: string;
  /** The browser sends the cards there. */
  paymentGatewayOrigin: string;
  /** How to connect to the database. */
  secret: ISecret;
}

/**
 * One machine that serves the web app and runs the API. Nothing can reach it from the internet, and
 * each new version of the code replaces it.
 */
export class StoreServer extends Construct {
  readonly instance: Instance;
  readonly port = Port.tcp(80);

  constructor(
    scope: Construct,
    id: string,
    { vpc, apiPath, webPath, paymentGatewayOrigin, secret }: StoreServerProps,
  ) {
    super(scope, id);

    const securityGroup = new SecurityGroup(this, "SecurityGroup", {
      vpc,
      description: "The server of the store",
    });

    const role = new Role(this, "Role", {
      assumedBy: new ServicePrincipal("ec2.amazonaws.com"),
      // To open a console from AWS, without SSH or its port.
      managedPolicies: [ManagedPolicy.fromAwsManagedPolicyName("AmazonSSMManagedInstanceCore")],
    });
    const parameters = Stack.of(this).formatArn({
      service: "ssm",
      resource: "parameter",
      resourceName: API_PARAMETERS_PATH.slice(1),
    });
    role.addToPolicy(
      new PolicyStatement({
        actions: ["ssm:GetParametersByPath"],
        resources: [parameters, `${parameters}/*`],
      }),
    );
    secret.grantRead(role);

    const api = new Asset(this, "ApiCode", {
      path: apiPath,
      // They change in each build, and that would replace the machine without need.
      exclude: ["node_modules/.*"],
    });
    api.grantRead(role);
    const web = new Asset(this, "WebFiles", { path: webPath });
    web.grantRead(role);

    const userData = UserData.forLinux();
    this.instance = new Instance(this, "Instance", {
      vpc,
      // AWS can run out of these machines in the first zone, `us-east-1a`.
      vpcSubnets: { subnets: vpc.publicSubnets.slice(1) },
      instanceType: InstanceType.of(InstanceClass.T4G, InstanceSize.MICRO),
      machineImage: MachineImage.latestAmazonLinux2023({ cpuType: AmazonLinuxCpuType.ARM_64 }),
      securityGroup,
      role,
      userData,
      userDataCausesReplacement: true,
      requireImdsv2: true,
    });

    userData.addCommands(
      ...getStartCommands({
        apiUrl: api.s3ObjectUrl,
        webUrl: web.s3ObjectUrl,
        nginxConfig: createNginxConfig({ paymentGatewayOrigin, apiPort: API_PORT }),
        secretArn: secret.secretArn,
        region: Stack.of(this).region,
      }),
    );
    // CloudFormation keeps the previous machine until this one says that it responds.
    userData.addSignalOnExitCommand(this.instance);
    this.instance.instance.cfnOptions.creationPolicy = {
      resourceSignal: { count: 1, timeout: Duration.minutes(10).toIsoString() },
    };
    this.instance.node.addDependency(role);
  }
}

interface StartOptions {
  apiUrl: string;
  webUrl: string;
  nginxConfig: string;
  secretArn: string;
  region: string;
}

/** What the machine runs the first time that it starts. */
function getStartCommands({
  apiUrl,
  webUrl,
  nginxConfig,
  secretArn,
  region,
}: StartOptions): string[] {
  return [
    "set -euo pipefail",
    `export AWS_DEFAULT_REGION=${region}`,
    "dnf install -y -q nginx nodejs24 jq unzip",

    `aws s3 cp --quiet ${apiUrl} /tmp/api.zip`,
    `aws s3 cp --quiet ${webUrl} /tmp/web.zip`,
    `unzip -q -o /tmp/api.zip -d ${API_PATH}`,
    // The zip has the same date in every version, and nginx would tell the browsers that nothing
    // changed. With `-DD`, the files get the date of today.
    `unzip -q -o -DD /tmp/web.zip -d ${WEB_PATH}`,
    // Neither the API nor nginx run as root.
    `chmod -R a+rX ${API_PATH} ${WEB_PATH}`,
    `curl -fsS --retry 5 -o ${DATABASE_CA} https://truststore.pki.rds.amazonaws.com/global/global-bundle.pem`,

    // Only root can read it. systemd gives the variables to the API.
    `install -m 600 /dev/null ${ENV_FILE}`,
    `echo "NODE_ENV=production" >> ${ENV_FILE}`,
    `echo "PORT=${API_PORT}" >> ${ENV_FILE}`,
    // nginx is the only proxy, and it says the IP of the client.
    `echo "TRUSTED_PROXIES=1" >> ${ENV_FILE}`,
    `aws secretsmanager get-secret-value --secret-id ${secretArn} --query SecretString --output text | jq -r '"DATABASE_URL=postgresql://" + .username + ":" + .password + "@" + .host + ":" + (.port | tostring) + "/" + .dbname + "?sslmode=verify-full&sslrootcert=${DATABASE_CA}"' >> ${ENV_FILE}`,
    `aws ssm get-parameters-by-path --path ${API_PARAMETERS_PATH} --with-decryption --output json | jq -r '.Parameters[] | (.Name | split("/") | last) + "=" + .Value' >> ${ENV_FILE}`,

    "cat > /etc/systemd/system/api.service <<'UNIT'",
    "[Unit]",
    "Description=API of the store",
    "Wants=network-online.target",
    "After=network-online.target",
    "",
    "[Service]",
    "DynamicUser=yes",
    `WorkingDirectory=${API_PATH}`,
    `EnvironmentFile=${ENV_FILE}`,
    // Both can run many times: they only do what is missing.
    "ExecStartPre=/usr/bin/node-24 dist/database/migrate.js",
    "ExecStartPre=/usr/bin/node-24 dist/database/seeders/products.seeder.js",
    "ExecStart=/usr/bin/node-24 dist/main.js",
    "Restart=always",
    "RestartSec=5",
    "",
    "[Install]",
    "WantedBy=multi-user.target",
    "UNIT",
    "cat > /etc/nginx/conf.d/store.conf <<'NGINX'",
    nginxConfig,
    "NGINX",
    "nginx -t",

    "systemctl daemon-reload",
    "systemctl enable --now nginx",
    // Without waiting, because the loop below does it.
    "systemctl enable --now --no-block api",

    `curl -fsS --retry 60 --retry-delay 3 --retry-all-errors -o /dev/null http://localhost/api/v1/products`,
    "curl -fsS -o /dev/null http://localhost/",
  ];
}
