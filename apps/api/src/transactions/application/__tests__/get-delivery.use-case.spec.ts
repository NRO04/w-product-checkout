import { err } from "../../../shared/result";
import { buildTransaction } from "../../domain/__tests__/build-transaction";
import { TransactionNotFoundError } from "../../domain/transaction-not-found.error";
import { GetDeliveryUseCase } from "../get-delivery.use-case";
import { InMemoryUnitOfWork } from "./in-memory-unit-of-work";

describe("GetDeliveryUseCase", () => {
  const { transactions: repository } = new InMemoryUnitOfWork();
  const useCase = new GetDeliveryUseCase(repository);

  it("returns the delivery of the transaction", async () => {
    const transaction = buildTransaction();
    repository.saved.push({ transaction, idempotencyKey: "key", requestHash: "request-hash" });

    await expect(useCase.execute(transaction.id)).resolves.toMatchObject({
      ok: true,
      value: { transactionId: transaction.id, status: "PENDING" },
    });
  });

  it("fails when the transaction doesn't exist", async () => {
    await expect(useCase.execute("missing-id")).resolves.toEqual(
      err(new TransactionNotFoundError("missing-id")),
    );
  });
});
