import { createEnv } from "@t3-oss/env-core";
import { z } from "zod";

const env = createEnv({
  clientPrefix: "VITE_",
  client: {
    // In production the API is in the same address as the web app.
    VITE_API_URL: z.url().optional(),
    VITE_PAYMENT_GATEWAY_URL: z.url(),
    // The private key must never get here, because the browser can read it.
    VITE_PAYMENT_GATEWAY_PUBLIC_KEY: z.string().startsWith("pub_"),
  },
  runtimeEnv: import.meta.env,
  emptyStringAsUndefined: true,
});

/** What changes between environments. The app doesn't start if a variable is missing or not valid. */
export const appConfig = {
  apiUrl: env.VITE_API_URL ?? window.location.origin,
  paymentGateway: {
    url: env.VITE_PAYMENT_GATEWAY_URL,
    publicKey: env.VITE_PAYMENT_GATEWAY_PUBLIC_KEY,
  },
};
