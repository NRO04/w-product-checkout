import { createEnv } from "@t3-oss/env-core";
import { z } from "zod";

export const env = createEnv({
  clientPrefix: "VITE_",
  client: {
    VITE_API_URL: z.url(),
    VITE_PAYMENT_GATEWAY_URL: z.url(),
    // The private key must never get here, because the browser can read it.
    VITE_PAYMENT_GATEWAY_PUBLIC_KEY: z.string().startsWith("pub_"),
  },
  runtimeEnv: import.meta.env,
  emptyStringAsUndefined: true,
});
