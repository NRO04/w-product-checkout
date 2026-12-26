import { Inject, Injectable } from "@nestjs/common";
import { err, ok, type Result } from "../../shared/result";
import type { PaymentGateway } from "../domain/payment-gateway";
import { PAYMENT_GATEWAY } from "../domain/payment-gateway";
import { type Transaction, TransactionStatus } from "../domain/transaction";
import { TransactionNotFoundError } from "../domain/transaction-not-found.error";
import type { TransactionRepository } from "../domain/transaction.repository";
import { TRANSACTION_REPOSITORY } from "../domain/transaction.repository";
import { FinalizeTransactionUseCase } from "./finalize-transaction.use-case";

@Injectable()
export class GetTransactionUseCase {
  constructor(
    @Inject(TRANSACTION_REPOSITORY) private readonly transactions: TransactionRepository,
    @Inject(PAYMENT_GATEWAY) private readonly gateway: PaymentGateway,
    private readonly finalizeTransaction: FinalizeTransactionUseCase,
  ) {}

  /**
   * Gets a transaction. While it's pending, it also asks the gateway and saves the result.
   *
   * @param id - Id of the transaction.
   * @returns The up-to-date transaction, or `TransactionNotFoundError`. If the gateway doesn't
   * answer, it's returned without changes.
   * @author Nicolas Rengifo
   */
  async execute(id: string): Promise<Result<Transaction, TransactionNotFoundError>> {
    const transaction = await this.transactions.findById(id);

    if (!transaction) {
      return err(new TransactionNotFoundError(id));
    }

    return ok(await this.refresh(transaction));
  }

  /** While it's pending, asks the gateway if the payment has finished. */
  private async refresh(transaction: Transaction): Promise<Transaction> {
    if (!transaction.isPending()) {
      return transaction;
    }

    const { id, reference, gatewayTransactionId } = transaction;
    const payment = gatewayTransactionId
      ? await this.gateway.findPayment(gatewayTransactionId)
      : await this.gateway.findPaymentByReference(reference);

    if (!payment.ok) {
      return transaction;
    }

    if (!payment.value) {
      return this.giveUpIfLate(transaction);
    }

    const { id: paymentId, status, reason } = payment.value;
    const current = gatewayTransactionId
      ? transaction
      : await this.transactions.saveGatewayTransactionId(id, paymentId);

    return status === TransactionStatus.PENDING
      ? current
      : this.finalizeTransaction.execute(current, { status, reason });
  }

  /** Marks as `ERROR` a charge that didn't reach the gateway in time. */
  private async giveUpIfLate(transaction: Transaction): Promise<Transaction> {
    return transaction.isChargeWindowOver(new Date())
      ? this.finalizeTransaction.execute(transaction, {
          status: TransactionStatus.ERROR,
          reason: "The payment didn't reach the gateway, so nothing was charged",
        })
      : transaction;
  }
}
