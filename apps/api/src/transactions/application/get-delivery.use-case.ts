import { Inject, Injectable } from "@nestjs/common";
import { err, ok, type Result } from "../../shared/result";
import type { DeliverySummary } from "../domain/delivery";
import { TransactionNotFoundError } from "../domain/transaction-not-found.error";
import type { TransactionRepository } from "../domain/transaction.repository";
import { TRANSACTION_REPOSITORY } from "../domain/transaction.repository";

@Injectable()
export class GetDeliveryUseCase {
  constructor(
    @Inject(TRANSACTION_REPOSITORY) private readonly transactions: TransactionRepository,
  ) {}

  /**
   * Gets the delivery of a transaction.
   *
   * @remarks
   * It doesn't ask the gateway. `GetTransactionUseCase` updates the payment and the delivery.
   *
   * @param transactionId - Id of the transaction.
   * @returns The delivery, or `TransactionNotFoundError`.
   * @author Nicolas Rengifo
   */
  async execute(transactionId: string): Promise<Result<DeliverySummary, TransactionNotFoundError>> {
    const delivery = await this.transactions.findDelivery(transactionId);

    return delivery ? ok(delivery) : err(new TransactionNotFoundError(transactionId));
  }
}
