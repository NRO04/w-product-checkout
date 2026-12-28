import { existsSync } from "node:fs";
import { loadEnvFile } from "node:process";
import { fileURLToPath } from "node:url";
import { App } from "aws-cdk-lib";
import { StoreStack } from "../lib/store-stack.ts";

const pathTo = (path: string) => fileURLToPath(new URL(path, import.meta.url));

// The same file that the web app was built with.
const webEnv = pathTo("../../apps/web/.env");
if (existsSync(webEnv)) loadEnvFile(webEnv);

const { VITE_PAYMENT_GATEWAY_URL, CDK_DEFAULT_ACCOUNT, CDK_DEFAULT_REGION } = process.env;
// The CDK gets them from the credentials.
if (!CDK_DEFAULT_ACCOUNT || !CDK_DEFAULT_REGION) {
  throw new Error(
    "No AWS account or region. Choose a profile that has them: export AWS_PROFILE=<name>",
  );
}
if (!VITE_PAYMENT_GATEWAY_URL) throw new Error("Fill VITE_PAYMENT_GATEWAY_URL in apps/web/.env");

new StoreStack(new App(), "Ritmo", {
  env: { account: CDK_DEFAULT_ACCOUNT, region: CDK_DEFAULT_REGION },
  description: "Ritmo, a store with a card checkout",
  apiPath: pathTo("../build/api"),
  webPath: pathTo("../../apps/web/dist"),
  paymentGatewayOrigin: new URL(VITE_PAYMENT_GATEWAY_URL).origin,
});
