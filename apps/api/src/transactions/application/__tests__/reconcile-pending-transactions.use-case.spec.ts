import { err, ok } from "../../../shared/result";
import { buildTransaction } from "../../domain/__tests__/build-transaction";
import { type PaymentGateway, PaymentGatewayUnavailableError } from "../../domain/payment-gateway";
import type { TransactionProps } from "../../domain/transaction";
import { FinalizeTransactionUseCase } from "../finalize-transaction.use-case";
import { GetTransactionUseCase } from "../get-transaction.use-case";
import { ReconcilePendingTransactionsUseCase } from "../reconcile-pending-transactions.use-case";
import { InMemoryUnitOfWork } from "./in-memory-unit-of-work";

const NOW = new Date("2026-12-26T10:00:00Z");
const secondsAgo = (seconds: number) => new Date(NOW.getTime() - seconds * 1_000);

describe("ReconcilePendingTransactionsUseCase", () => {
  const findPayment = jest.fn<ReturnType<PaymentGateway["findPayment"]>, [string]>();

  const setUp = (transactions: Partial<TransactionProps>[]) => {
    const unitOfWork = new InMemoryUnitOfWork(0);
    const repository = unitOfWork.transactions;
    repository.saved = transactions.map((props, index) => ({
      transaction: buildTransaction({
        id: `transaction-${String(index).padStart(2, "0")}`,
        gatewayTransactionId: `gateway-${index}`,
        quantity: 1,
        createdAt: secondsAgo(600),
        ...props,
      }),
      idempotencyKey: `key-${index}`,
      requestHash: "request-hash",
    }));
    const getTransaction = new GetTransactionUseCase(
      repository,
      { charge: jest.fn(), findPayment, findPaymentByReference: jest.fn() },
      new FinalizeTransactionUseCase(repository, unitOfWork),
    );

    return {
      unitOfWork,
      statuses: () => repository.saved.map(({ transaction }) => transaction.status),
      useCase: new ReconcilePendingTransactionsUseCase(repository, getTransaction),
    };
  };

  beforeEach(() => {
    findPayment
      .mockReset()
      .mockImplementation(async (id) => ok({ id, status: "DECLINED", reason: null }));
  });

  it("does nothing when no transaction is pending", async () => {
    const { useCase } = setUp([{ status: "APPROVED" }]);

    await expect(useCase.execute(NOW)).resolves.toEqual({ checked: 0, finished: 0, failures: [] });
    expect(findPayment).not.toHaveBeenCalled();
  });

  it.each([
    { seconds: 119, checked: 0 },
    { seconds: 120, checked: 0 },
    { seconds: 121, checked: 1 },
  ])("after $seconds seconds pending, checks $checked", async ({ seconds, checked }) => {
    const { useCase } = setUp([{ createdAt: secondsAgo(seconds) }]);

    await expect(useCase.execute(NOW)).resolves.toMatchObject({ checked });
  });

  it.each([4, 5, 6, 10, 12])("finalizes %i old ones and returns their units", async (count) => {
    const { useCase, statuses, unitOfWork } = setUp(Array.from({ length: count }, () => ({})));

    const result = await useCase.execute(NOW);

    expect(result).toEqual({ checked: count, finished: count, failures: [] });
    expect(new Set(statuses())).toEqual(new Set(["DECLINED"]));
    expect(unitOfWork.stock).toBe(count);
  });

  it("asks the gateway for 5 payments at a time, at most", async () => {
    const { useCase } = setUp(Array.from({ length: 12 }, () => ({})));
    let running = 0;
    let highest = 0;
    findPayment.mockImplementation(async (id) => {
      running += 1;
      highest = Math.max(highest, running);
      await new Promise((resolve) => setTimeout(resolve, 1));
      running -= 1;

      return ok({ id, status: "APPROVED", reason: null });
    });

    await useCase.execute(NOW);

    expect(highest).toBe(5);
  });

  it("checks once the ones that are still pending in the gateway", async () => {
    const { useCase, unitOfWork } = setUp(Array.from({ length: 6 }, () => ({})));
    findPayment.mockResolvedValue(err(new PaymentGatewayUnavailableError()));

    await expect(useCase.execute(NOW)).resolves.toEqual({ checked: 6, finished: 0, failures: [] });
    expect(findPayment).toHaveBeenCalledTimes(6);
    expect(unitOfWork.stock).toBe(0);
  });

  it("continues with the rest when one fails", async () => {
    const { useCase, statuses } = setUp([{}, {}, {}]);
    const error = new Error("Unexpected");
    findPayment.mockImplementation(async (id) => {
      if (id === "gateway-1") {
        throw error;
      }

      return ok({ id, status: "APPROVED", reason: null });
    });

    await expect(useCase.execute(NOW)).resolves.toEqual({
      checked: 3,
      finished: 2,
      failures: [{ transactionId: "transaction-01", error }],
    });
    expect(statuses()).toEqual(["APPROVED", "PENDING", "APPROVED"]);
  });
});
