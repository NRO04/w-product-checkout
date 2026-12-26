export const DeliveryStatus = {
  PENDING: "PENDING",
  CONFIRMED: "CONFIRMED",
  CANCELLED: "CANCELLED",
} as const;

export type DeliveryStatus = (typeof DeliveryStatus)[keyof typeof DeliveryStatus];

/** Where a purchase has to be sent. */
export interface Delivery {
  recipientName: string;
  phoneNumber: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  region: string;
  postalCode?: string;
  notes?: string;
}

/** Doesn't include the address, so it's safe to show to anyone who has the transaction id. */
export interface DeliverySummary {
  id: string;
  transactionId: string;
  status: DeliveryStatus;
}
