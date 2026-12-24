export class TransactionNotFoundError extends Error {
  readonly code = "TRANSACTION_NOT_FOUND";
  constructor(readonly transactionId: string) {
    super(`Transaction ${transactionId} was not found`);
    this.name = "TransactionNotFoundError";
  }
}
