import { err, ok } from "../../../shared/result";
import { buildTransaction } from "../../domain/__tests__/build-transaction";
import { type PaymentGateway, PaymentGatewayUnavailableError } from "../../domain/payment-gateway";
import type { TransactionProps } from "../../domain/transaction";
import { TransactionNotFoundError } from "../../domain/transaction-not-found.error";
import { FinalizeTransactionUseCase } from "../finalize-transaction.use-case";
import { GetTransactionUseCase } from "../get-transaction.use-case";
import { InMemoryUnitOfWork } from "./in-memory-unit-of-work";

describe("GetTransactionUseCase", () => {
  const findPayment = jest.fn<ReturnType<PaymentGateway["findPayment"]>, [string]>();

  const setUp = (props: Partial<TransactionProps> = {}) => {
    const transaction = buildTransaction({ quantity: 2, ...props });
    const unitOfWork = new InMemoryUnitOfWork(8);
    const repository = unitOfWork.transactions;
    repository.saved.push({ transaction, idempotencyKey: "key" });
    const useCase = new GetTransactionUseCase(
      repository,
      { charge: jest.fn(), findPayment },
      new FinalizeTransactionUseCase(repository, unitOfWork),
    );

    return { transaction, repository, unitOfWork, useCase };
  };

  beforeEach(() => {
    findPayment.mockReset();
  });

  it("fails when it doesn't exist", async () => {
    const { useCase } = setUp();

    await expect(useCase.execute("missing-id")).resolves.toEqual(
      err(new TransactionNotFoundError("missing-id")),
    );
  });

  it.each([
    { status: "APPROVED", stock: 8 },
    { status: "DECLINED", stock: 10 },
  ] as const)("saves the result when the payment is $status", async ({ status, stock }) => {
    const { transaction, repository, unitOfWork, useCase } = setUp();
    findPayment.mockResolvedValue(ok({ id: "gateway-1", status, reason: null }));

    const result = await useCase.execute(transaction.id);

    expect(findPayment).toHaveBeenCalledWith("gateway-1");
    expect(result).toMatchObject({ ok: true, value: { status } });
    await expect(repository.findById(transaction.id)).resolves.toMatchObject({ status });
    expect(unitOfWork.stock).toBe(stock);
  });

  it("returns the stock once when two requests get the result at the same time", async () => {
    const { transaction, unitOfWork, useCase } = setUp();
    findPayment.mockResolvedValue(ok({ id: "gateway-1", status: "DECLINED", reason: null }));

    await Promise.all([useCase.execute(transaction.id), useCase.execute(transaction.id)]);

    expect(unitOfWork.stock).toBe(10);
  });

  it.each([
    {
      name: "is still pending",
      payment: ok({ id: "1", status: "PENDING", reason: null } as const),
    },
    { name: "can't be checked", payment: err(new PaymentGatewayUnavailableError()) },
  ])("stays PENDING when the payment $name", async ({ payment }) => {
    const { transaction, useCase } = setUp();
    findPayment.mockResolvedValue(payment);

    await expect(useCase.execute(transaction.id)).resolves.toEqual(ok(transaction));
  });

  it.each([
    { name: "it already finished", props: { status: "APPROVED" } as const },
    { name: "the gateway never confirmed it", props: { gatewayTransactionId: null } },
  ])("doesn't ask the gateway when $name", async ({ props }) => {
    const { transaction, useCase } = setUp(props);

    await expect(useCase.execute(transaction.id)).resolves.toEqual(ok(transaction));
    expect(findPayment).not.toHaveBeenCalled();
  });
});
