import type { Result } from "#/shared/lib/result";
import type { SavedCard } from "./card";
import type { DeliveryDetails } from "./delivery";
import type { Acceptance } from "./payment-gateway";

export interface Order {
  productId: string;
  quantity: number;
  card: SavedCard;
  delivery: DeliveryDetails;
  acceptance: Acceptance;
}

/**
 * - `OUT_OF_STOCK`: someone else bought the units. Nothing was charged.
 * - `INVALID`: the store doesn't accept the order. Nothing was charged.
 * - `ORDER_CHANGED`: the key belongs to another order, which did arrive.
 * - `UNCONFIRMED`: there was no answer, so the card may have been charged.
 */
export type PlaceOrderError = "OUT_OF_STOCK" | "INVALID" | "ORDER_CHANGED" | "UNCONFIRMED";

export interface OrderService {
  /**
   * Buys the product and charges the card.
   *
   * @param idempotencyKey - Sending the same order again with the same key doesn't charge twice.
   * @returns The id of the transaction. Its payment can still be pending, or be declined.
   * @author Nicolas Rengifo
   */
  place(order: Order, idempotencyKey: string): Promise<Result<string, PlaceOrderError>>;
}
