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

/** Delivery without the address. */
export interface DeliverySummary {
  id: string;
  transactionId: string;
  status: DeliveryStatus;
}
