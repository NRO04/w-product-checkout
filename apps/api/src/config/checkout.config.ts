import { registerAs } from "@nestjs/config";
import { z } from "zod";

// Environment variables are always text. Not using z.coerce.number() because it
// turns an empty variable into 0, which would silently make the fee free.
const cents = z
  .string()
  .regex(/^\d+$/, "must be a whole number of cents")
  .transform(Number)
  .pipe(z.int());

const schema = z.object({
  CHECKOUT_BASE_FEE_IN_CENTS: cents.default(300_000), // $3.000 COP
  CHECKOUT_DELIVERY_FEE_IN_CENTS: cents.default(990_000), // $9.900 COP
});

export const checkoutConfig = registerAs("checkout", () => {
  const env = schema.parse(process.env);

  return {
    baseFeeInCents: env.CHECKOUT_BASE_FEE_IN_CENTS,
    deliveryFeeInCents: env.CHECKOUT_DELIVERY_FEE_IN_CENTS,
  };
});
