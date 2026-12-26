import { buildTransaction } from "../../domain/__tests__/build-transaction";
import { FinalizeTransactionUseCase } from "../finalize-transaction.use-case";
import { InMemoryUnitOfWork } from "./in-memory-unit-of-work";

describe("FinalizeTransactionUseCase", () => {
  const setUp = () => {
    const unitOfWork = new InMemoryUnitOfWork(8);

    return {
      unitOfWork,
      useCase: new FinalizeTransactionUseCase(unitOfWork.transactions, unitOfWork),
    };
  };

  it("doesn't change a transaction that already has a final status", async () => {
    const { unitOfWork, useCase } = setUp();
    const transaction = buildTransaction({ status: "APPROVED" });
    unitOfWork.transactions.saved.push({
      transaction,
      idempotencyKey: "key",
      requestHash: "request-hash",
    });

    const result = await useCase.execute(transaction, { status: "DECLINED", reason: null });

    expect(result).toBe(transaction);
    expect(unitOfWork.stock).toBe(8);
  });

  it("returns the saved result when another request finalized it first", async () => {
    const { unitOfWork, useCase } = setUp();
    const approved = buildTransaction({ status: "APPROVED" });
    unitOfWork.transactions.saved.push({
      transaction: approved,
      idempotencyKey: "key",
      requestHash: "request-hash",
    });

    const result = await useCase.execute(buildTransaction(), { status: "DECLINED", reason: null });

    expect(result).toBe(approved);
    expect(unitOfWork.stock).toBe(8);
  });
});
