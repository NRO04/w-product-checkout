export class TransactionAlreadyFinalizedError extends Error {
  readonly code = "TRANSACTION_ALREADY_FINALIZED";
  constructor(readonly transactionId: string) {
    super(`Transaction ${transactionId} already has a final status`);
    this.name = "TransactionAlreadyFinalizedError";
  }
}
