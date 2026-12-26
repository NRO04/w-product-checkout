export type DeliveryStatus = "PENDING" | "CONFIRMED" | "CANCELLED";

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
