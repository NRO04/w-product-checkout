import { Duration, RemovalPolicy } from "aws-cdk-lib";
import {
  InstanceClass,
  InstanceSize,
  InstanceType,
  type IVpc,
  SubnetType,
} from "aws-cdk-lib/aws-ec2";
import {
  Credentials,
  DatabaseInstance,
  DatabaseInstanceEngine,
  PostgresEngineVersion,
  StorageType,
} from "aws-cdk-lib/aws-rds";
import type { ISecret } from "aws-cdk-lib/aws-secretsmanager";
import { Construct } from "constructs";

/** Postgres in subnets without internet. */
export class StoreDatabase extends Construct {
  readonly database: DatabaseInstance;
  /** The user, the password and the address. AWS generates it. */
  readonly secret: ISecret;

  constructor(scope: Construct, id: string, { vpc }: { vpc: IVpc }) {
    super(scope, id);

    this.database = new DatabaseInstance(this, "Instance", {
      // The tables use `uuidv7()`, which is new in 18.
      engine: DatabaseInstanceEngine.postgres({ version: PostgresEngineVersion.VER_18 }),
      instanceType: InstanceType.of(InstanceClass.T4G, InstanceSize.MICRO),
      vpc,
      vpcSubnets: { subnetType: SubnetType.PRIVATE_ISOLATED },
      databaseName: "checkout",
      // The password goes in a URL.
      credentials: Credentials.fromGeneratedSecret("checkout", {
        excludeCharacters: URL_CHARACTERS,
      }),
      storageType: StorageType.GP3,
      allocatedStorage: 20,
      storageEncrypted: true,
      backupRetention: Duration.days(1),
      // It's a demo: destroying the stack must not leave anything that costs money.
      removalPolicy: RemovalPolicy.DESTROY,
      deleteAutomatedBackups: true,
    });

    this.secret = this.database.secret!;
  }
}

/** The ones that a URL would need to escape. AWS needs at least one symbol, so `-._~` stay. */
const URL_CHARACTERS = " !\"#$%&'()*+,/:;<=>?@[\\]^`{|}";
