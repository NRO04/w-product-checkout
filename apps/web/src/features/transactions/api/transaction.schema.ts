import { z } from "zod";

export const transactionSchema = z.object({
  id: z.uuid(),
  reference: z.string(),
  status: z.enum(["PENDING", "APPROVED", "DECLINED", "VOIDED", "ERROR"]),
  productId: z.uuid(),
  quantity: z.int(),
  totalInCents: z.int(),
  card: z.object({ brand: z.string(), lastFour: z.string() }),
});

export const transactionResponseSchema = z.object({ data: transactionSchema });

export type Transaction = z.infer<typeof transactionSchema>;
export type TransactionStatus = Transaction["status"];
export type TransactionResponse = z.infer<typeof transactionResponseSchema>;
