import { z } from "zod";
import { DeliveryStatus, type DeliverySummary } from "../../../domain/delivery";

/** Leaves out the address, because the endpoint is public. */
export const deliveryResponseSchema = z
  .object({
    id: z.uuid(),
    transactionId: z.uuid(),
    status: z.enum(DeliveryStatus),
  })
  .meta({
    example: {
      id: "0199c0de-0000-7000-8000-000000000020",
      transactionId: "0199c0de-0000-7000-8000-000000000010",
      status: "CONFIRMED",
    },
  });

export type DeliveryResponseDto = z.infer<typeof deliveryResponseSchema>;

export function toDeliveryResponse(delivery: DeliverySummary): DeliveryResponseDto {
  return {
    id: delivery.id,
    transactionId: delivery.transactionId,
    status: delivery.status,
  };
}
