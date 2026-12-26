import { err, ok, type Result } from "../../shared/result";
import { DeliveryStatus } from "./delivery";
import { TransactionAlreadyFinalizedError } from "./transaction-already-finalized.error";

/** Much longer than a charge can take, so one that's still on its way is never given up. */
const CHARGE_WINDOW_IN_MS = 5 * 60_000;

export const TransactionStatus = {
  PENDING: "PENDING",
  APPROVED: "APPROVED",
  DECLINED: "DECLINED",
  VOIDED: "VOIDED",
  ERROR: "ERROR",
} as const;

export type TransactionStatus = (typeof TransactionStatus)[keyof typeof TransactionStatus];
export type FinalTransactionStatus = Exclude<TransactionStatus, typeof TransactionStatus.PENDING>;

/** Copied from the checkout summary, so later price changes don't affect past sales. */
export interface TransactionAmounts {
  currency: string;
  unitPriceInCents: number;
  baseFeeInCents: number;
  deliveryFeeInCents: number;
  totalInCents: number;
}

/** What's safe to keep about the card. The number never reaches the API. */
export interface TransactionCard {
  brand: string;
  lastFour: string;
  installments: number;
}

export interface TransactionProps {
  id: string;
  /** How the payment gateway knows this purchase. */
  reference: string;
  productId: string;
  quantity: number;
  amounts: TransactionAmounts;
  card: TransactionCard;
  status: TransactionStatus;
  statusReason: string | null;
  /** `null` until the payment gateway accepts the charge. */
  gatewayTransactionId: string | null;
  createdAt: Date;
  /** `null` while it's pending. */
  finalizedAt: Date | null;
}

export interface PaymentOutcome {
  status: FinalTransactionStatus;
  reason: string | null;
  finalizedAt: Date;
}

export class Transaction {
  readonly id: string;
  readonly reference: string;
  readonly productId: string;
  readonly quantity: number;
  readonly amounts: Readonly<TransactionAmounts>;
  readonly card: Readonly<TransactionCard>;
  readonly status: TransactionStatus;
  readonly statusReason: string | null;
  readonly gatewayTransactionId: string | null;
  readonly createdAt: Date;
  readonly finalizedAt: Date | null;

  constructor(props: TransactionProps) {
    this.id = props.id;
    this.reference = props.reference;
    this.productId = props.productId;
    this.quantity = props.quantity;
    this.amounts = props.amounts;
    this.card = props.card;
    this.status = props.status;
    this.statusReason = props.statusReason;
    this.gatewayTransactionId = props.gatewayTransactionId;
    this.createdAt = props.createdAt;
    this.finalizedAt = props.finalizedAt;
  }

  /**
   * Checks if the payment hasn't finished yet.
   * @author Nicolas Rengifo
   */
  isPending(): boolean {
    return this.status === TransactionStatus.PENDING;
  }

  /**
   * Checks if it's too late for a charge that the gateway doesn't have to arrive.
   *
   * @param now - Current date.
   * @returns `true` when more than 5 minutes have passed since the purchase.
   * @author Nicolas Rengifo
   */
  isChargeWindowOver(now: Date): boolean {
    return now.getTime() - this.createdAt.getTime() > CHARGE_WINDOW_IN_MS;
  }

  /**
   * Checks if its units have to go back to the stock.
   *
   * @returns `true` when the payment finished without being approved. While it's pending, the units
   * stay on hold.
   * @author Nicolas Rengifo
   */
  shouldReturnStock(): boolean {
    return !this.isPending() && this.status !== TransactionStatus.APPROVED;
  }

  /**
   * Gets the status that its delivery must have.
   *
   * @returns `CONFIRMED` if the payment was approved, `CANCELLED` if it failed, or `PENDING` until it
   * finishes.
   * @author Nicolas Rengifo
   */
  getDeliveryStatus(): DeliveryStatus {
    if (this.isPending()) {
      return DeliveryStatus.PENDING;
    }

    return this.status === TransactionStatus.APPROVED
      ? DeliveryStatus.CONFIRMED
      : DeliveryStatus.CANCELLED;
  }

  /**
   * Applies the result of the payment. A transaction leaves `PENDING` only once.
   *
   * @param outcome - Final status, its reason and when it happened.
   * @returns A new transaction, leaving this one as it was, or `TransactionAlreadyFinalizedError`.
   * @author Nicolas Rengifo
   */
  finalize(outcome: PaymentOutcome): Result<Transaction, TransactionAlreadyFinalizedError> {
    if (!this.isPending()) {
      return err(new TransactionAlreadyFinalizedError(this.id));
    }

    return ok(
      new Transaction({
        id: this.id,
        reference: this.reference,
        productId: this.productId,
        quantity: this.quantity,
        amounts: this.amounts,
        card: this.card,
        gatewayTransactionId: this.gatewayTransactionId,
        createdAt: this.createdAt,
        status: outcome.status,
        statusReason: outcome.reason,
        finalizedAt: outcome.finalizedAt,
      }),
    );
  }
}
