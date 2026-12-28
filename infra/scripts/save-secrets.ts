import { loadEnvFile } from "node:process";
import { fileURLToPath } from "node:url";
import { ParameterType, PutParameterCommand, SSMClient } from "@aws-sdk/client-ssm";
import { API_PARAMETERS, API_PARAMETERS_PATH } from "../lib/api-parameters.ts";

/** Copies the keys of the payment gateway from `apps/api/.env` to AWS, encrypted. */
loadEnvFile(fileURLToPath(new URL("../../apps/api/.env", import.meta.url)));

const parameters = API_PARAMETERS.map((name) => {
  const value = process.env[name];
  if (!value) throw new Error(`Fill ${name} in apps/api/.env`);

  return { name: `${API_PARAMETERS_PATH}/${name}`, value };
});

const ssm = new SSMClient();

for (const { name, value } of parameters) {
  await ssm.send(
    new PutParameterCommand({
      Name: name,
      Value: value,
      Type: ParameterType.SECURE_STRING,
      Overwrite: true,
    }),
  );
  console.log(`Saved ${name}`);
}
