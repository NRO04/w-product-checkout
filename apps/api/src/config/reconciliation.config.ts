import { registerAs } from "@nestjs/config";
import { z } from "zod";

const schema = z.object({
  RECONCILIATION_ENABLED: z.stringbool().default(true),
});

export const reconciliationConfig = registerAs("reconciliation", () => {
  const env = schema.parse(process.env);

  return { isEnabled: env.RECONCILIATION_ENABLED };
});
