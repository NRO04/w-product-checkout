import { z } from "zod";

export const transactionParamsSchema = z.object({
  id: z.uuid(),
});

export type TransactionParamsDto = z.infer<typeof transactionParamsSchema>;
