import { Duration, Stack } from "aws-cdk-lib";
import {
  AmazonLinuxCpuType,
  Instance,
  InstanceClass,
  InstanceSize,
  InstanceType,
  type IVpc,
  MachineImage,
  Peer,
  Port,
  PrefixList,
  SecurityGroup,
  SubnetType,
  UserData,
} from "aws-cdk-lib/aws-ec2";
import { ManagedPolicy, PolicyStatement, Role, ServicePrincipal } from "aws-cdk-lib/aws-iam";
import { Asset } from "aws-cdk-lib/aws-s3-assets";
import type { ISecret } from "aws-cdk-lib/aws-secretsmanager";
import { Construct } from "constructs";
import { API_PARAMETERS_PATH } from "./api-parameters.ts";

const PORT = 3000;
const CODE = "/opt/api";
const ENV_FILE = "/etc/api.env";
const DATABASE_CA = "/etc/pki/rds.pem";

interface ApiServerProps {
  vpc: IVpc;
  /** Folder with the API, already built and with its dependencies. */
  codePath: string;
  /** How to connect to the database. */
  secret: ISecret;
}

/** One machine that runs the API. Each new version of the code replaces it. */
export class ApiServer extends Construct {
  readonly instance: Instance;
  readonly port = PORT;

  constructor(scope: Construct, id: string, { vpc, codePath, secret }: ApiServerProps) {
    super(scope, id);

    const securityGroup = new SecurityGroup(this, "SecurityGroup", {
      vpc,
      description: "The API, only for CloudFront",
    });
    const cloudFront = PrefixList.fromLookup(this, "CloudFront", {
      prefixListName: "com.amazonaws.global.cloudfront.origin-facing",
    });
    securityGroup.addIngressRule(
      Peer.prefixList(cloudFront.prefixListId),
      Port.tcp(PORT),
      "CloudFront",
    );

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
      new PolicyStatement({ actions: ["ssm:GetParametersByPath"], resources: [parameters] }),
    );
    secret.grantRead(role);

    const code = new Asset(this, "Code", {
      path: codePath,
      // They change in each build, and that would replace the machine without need.
      exclude: ["node_modules/.*"],
    });
    code.grantRead(role);

    const userData = UserData.forLinux();
    this.instance = new Instance(this, "Instance", {
      vpc,
      vpcSubnets: { subnetType: SubnetType.PUBLIC },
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
        codeUrl: code.s3ObjectUrl,
        secretArn: secret.secretArn,
        region: Stack.of(this).region,
      }),
    );
    // CloudFormation keeps the previous machine until this one says that the API responds.
    userData.addSignalOnExitCommand(this.instance);
    this.instance.instance.cfnOptions.creationPolicy = {
      resourceSignal: { count: 1, timeout: Duration.minutes(10).toIsoString() },
    };
    this.instance.node.addDependency(role);
  }
}

interface StartOptions {
  codeUrl: string;
  secretArn: string;
  region: string;
}

/** What the machine runs the first time that it starts. */
function getStartCommands({ codeUrl, secretArn, region }: StartOptions): string[] {
  return [
    "set -euo pipefail",
    `export AWS_DEFAULT_REGION=${region}`,
    "dnf install -y -q nodejs24 jq unzip",

    `mkdir -p ${CODE}`,
    `aws s3 cp --quiet ${codeUrl} /tmp/api.zip`,
    `unzip -q -o /tmp/api.zip -d ${CODE}`,
    // The API doesn't run as root.
    `chmod -R a+rX ${CODE}`,
    `curl -fsS --retry 5 -o ${DATABASE_CA} https://truststore.pki.rds.amazonaws.com/global/global-bundle.pem`,

    // Only root can read it. systemd gives the variables to the API.
    `install -m 600 /dev/null ${ENV_FILE}`,
    `echo "NODE_ENV=production" >> ${ENV_FILE}`,
    `echo "PORT=${PORT}" >> ${ENV_FILE}`,
    // CloudFront is the only proxy.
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
    `WorkingDirectory=${CODE}`,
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
    "systemctl daemon-reload",
    // Without waiting, because the loop below does it.
    "systemctl enable --now --no-block api",

    `curl -fsS --retry 60 --retry-delay 3 --retry-all-errors -o /dev/null http://localhost:${PORT}/v1/products`,
  ];
}
