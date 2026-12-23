import { registerAs } from "@nestjs/config";
import { z } from "zod";

const schema = z.object({
  PAYMENT_GATEWAY_URL: z.url(),
  PAYMENT_GATEWAY_PRIVATE_KEY: z.string().min(1),
  PAYMENT_GATEWAY_INTEGRITY_SECRET: z.string().min(1),
});

export const paymentGatewayConfig = registerAs("paymentGateway", () => {
  const env = schema.parse(process.env);

  return {
    url: env.PAYMENT_GATEWAY_URL,
    privateKey: env.PAYMENT_GATEWAY_PRIVATE_KEY,
    integritySecret: env.PAYMENT_GATEWAY_INTEGRITY_SECRET,
  };
});
