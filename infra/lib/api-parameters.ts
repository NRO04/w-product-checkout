/** Where the secrets of the API are in Parameter Store. Each one becomes an environment variable. */
export const API_PARAMETERS_PATH = "/ritmo/api";

/** They aren't in the code of the infrastructure, and `pnpm run secrets` saves them. */
export const API_PARAMETERS = [
  "PAYMENT_GATEWAY_URL",
  "PAYMENT_GATEWAY_PRIVATE_KEY",
  "PAYMENT_GATEWAY_INTEGRITY_SECRET",
];
