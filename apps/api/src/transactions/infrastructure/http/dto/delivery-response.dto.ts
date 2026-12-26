import type { DeliveryStatus, DeliverySummary } from "../../../domain/delivery";

/** Doesn't include the address: there's no login to know who is asking. */
export interface DeliveryResponseDto {
  id: string;
  transactionId: string;
  status: DeliveryStatus;
}

export function toDeliveryResponse(delivery: DeliverySummary): DeliveryResponseDto {
  return {
    id: delivery.id,
    transactionId: delivery.transactionId,
    status: delivery.status,
  };
}
