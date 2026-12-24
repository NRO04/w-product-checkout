import { buildTransaction } from "../../domain/__tests__/build-transaction";
import { FinalizeTransactionUseCase } from "../finalize-transaction.use-case";
import { InMemoryTransactionRepository } from "./in-memory-transaction.repository";

describe("FinalizeTransactionUseCase", () => {
  it("doesn't change a transaction that already has a final status", async () => {
    const repository = new InMemoryTransactionRepository(8);
    const transaction = buildTransaction({ status: "APPROVED" });
    repository.saved.push({ transaction, idempotencyKey: "key" });

    const result = await new FinalizeTransactionUseCase(repository).execute(transaction, {
      status: "DECLINED",
      reason: null,
    });

    expect(result).toBe(transaction);
    expect(repository.stock).toBe(8);
  });
});
