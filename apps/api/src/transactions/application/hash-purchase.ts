import { createHash } from "node:crypto";
import type { Customer } from "../domain/customer";
import type { Delivery } from "../domain/delivery";

export interface Purchase {
  productId: string;
  quantity: number;
  customer: Customer;
  delivery: Delivery;
  payment: {
    cardBrand: string;
    cardLastFour: string;
    installments: number;
  };
}

/**
 * Summarizes what the customer is buying, to know if two requests are the same purchase.
 *
 * @remarks
 * The tokens of the card and the acceptance aren't included, because each attempt can have new ones.
 *
 * @param purchase - What the customer sent.
 * @returns A SHA-256 in hexadecimal.
 * @author Nicolas Rengifo
 */
export function hashPurchase({
  productId,
  quantity,
  customer,
  delivery,
  payment,
}: Purchase): string {
  // The order is fixed, and a missing field becomes `null`.
  const fields = [
    productId,
    quantity,
    customer.fullName,
    customer.email,
    customer.phoneNumber,
    customer.legalIdType,
    customer.legalId,
    delivery.recipientName,
    delivery.phoneNumber,
    delivery.addressLine1,
    delivery.addressLine2,
    delivery.city,
    delivery.region,
    delivery.postalCode,
    delivery.notes,
    payment.cardBrand,
    payment.cardLastFour,
    payment.installments,
  ];

  return createHash("sha256").update(JSON.stringify(fields)).digest("hex");
}
