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
  const findPaymentByReference = jest.fn<
    ReturnType<PaymentGateway["findPaymentByReference"]>,
    [string]
  >();

  const setUp = (props: Partial<TransactionProps> = {}) => {
    const transaction = buildTransaction({ quantity: 2, ...props });
    const unitOfWork = new InMemoryUnitOfWork(8);
    const repository = unitOfWork.transactions;
    repository.saved.push({ transaction, idempotencyKey: "key", requestHash: "request-hash" });
    const useCase = new GetTransactionUseCase(
      repository,
      { charge: jest.fn(), findPayment, findPaymentByReference },
      new FinalizeTransactionUseCase(repository, unitOfWork),
    );

    return { transaction, repository, unitOfWork, useCase };
  };

  beforeEach(() => {
    findPayment.mockReset();
    findPaymentByReference.mockReset();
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

  it("doesn't ask the gateway when it already finished", async () => {
    const { transaction, useCase } = setUp({ status: "APPROVED" });

    await expect(useCase.execute(transaction.id)).resolves.toEqual(ok(transaction));
    expect(findPayment).not.toHaveBeenCalled();
    expect(findPaymentByReference).not.toHaveBeenCalled();
  });

  describe("when the gateway never answered the charge", () => {
    const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000);

    it.each([
      { status: "PENDING", stock: 8 },
      { status: "APPROVED", stock: 8 },
      { status: "DECLINED", stock: 10 },
    ] as const)("finds the $status payment by its reference", async ({ status, stock }) => {
      const { transaction, unitOfWork, useCase } = setUp({ gatewayTransactionId: null });
      findPaymentByReference.mockResolvedValue(ok({ id: "gateway-2", status, reason: null }));

      const result = await useCase.execute(transaction.id);

      expect(findPaymentByReference).toHaveBeenCalledWith("reference-1");
      expect(result).toMatchObject({
        ok: true,
        value: { status, gatewayTransactionId: "gateway-2" },
      });
      expect(unitOfWork.stock).toBe(stock);
    });

    it("waits while the charge could still be on its way", async () => {
      const { transaction, unitOfWork, useCase } = setUp({
        gatewayTransactionId: null,
        createdAt: minutesAgo(1),
      });
      findPaymentByReference.mockResolvedValue(ok(null));

      await expect(useCase.execute(transaction.id)).resolves.toEqual(ok(transaction));
      expect(unitOfWork.stock).toBe(8);
    });

    it("ends as ERROR and returns the stock when the charge never arrived", async () => {
      const { transaction, unitOfWork, useCase } = setUp({
        gatewayTransactionId: null,
        createdAt: minutesAgo(10),
      });
      findPaymentByReference.mockResolvedValue(ok(null));

      const result = await useCase.execute(transaction.id);

      expect(result).toMatchObject({ ok: true, value: { status: "ERROR" } });
      expect(unitOfWork.stock).toBe(10);
    });

    it("keeps the units on hold, even if it's late, when the gateway can't be asked", async () => {
      const { transaction, unitOfWork, useCase } = setUp({
        gatewayTransactionId: null,
        createdAt: minutesAgo(10),
      });
      findPaymentByReference.mockResolvedValue(err(new PaymentGatewayUnavailableError()));

      await expect(useCase.execute(transaction.id)).resolves.toEqual(ok(transaction));
      expect(unitOfWork.stock).toBe(8);
    });
  });
});
