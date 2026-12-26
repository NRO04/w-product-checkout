import { registerAs } from "@nestjs/config";
import { z } from "zod";

// z.coerce.number() would turn an empty variable into a fee of 0.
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
