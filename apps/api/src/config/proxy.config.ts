import { registerAs } from "@nestjs/config";
import { z } from "zod";

const schema = z.object({
  TRUSTED_PROXIES: z
    .string()
    .regex(/^\d+$/, "must be the number of proxies in front of the API")
    .default("0")
    .transform(Number),
});

export const proxyConfig = registerAs("proxy", () => {
  const env = schema.parse(process.env);

  return { trustedProxies: env.TRUSTED_PROXIES };
});
