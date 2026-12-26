import { GetCheckoutSummaryUseCase } from "../../../checkout/application/get-checkout-summary.use-case";
import { InsufficientStockError } from "../../../checkout/domain/insufficient-stock.error";
import { buildProduct } from "../../../products/application/__tests__/build-product";
import { GetProductUseCase } from "../../../products/application/get-product.use-case";
import { ProductNotFoundError } from "../../../products/domain/product-not-found.error";
import { err, ok } from "../../../shared/result";
import {
  type PaymentGateway,
  PaymentGatewayUnavailableError,
  PaymentRejectedError,
} from "../../domain/payment-gateway";
import {
  type CreateTransactionInput,
  CreateTransactionUseCase,
} from "../create-transaction.use-case";
import { FinalizeTransactionUseCase } from "../finalize-transaction.use-case";
import { IdempotencyKeyReusedError } from "../../domain/idempotency-key-reused.error";
import { InMemoryUnitOfWork } from "./in-memory-unit-of-work";

const input: CreateTransactionInput = {
  idempotencyKey: "0199c0de-0000-7000-8000-000000000099",
  productId: buildProduct().id,
  quantity: 2,
  customer: { fullName: "Ana Ruiz", email: "ana@example.com", phoneNumber: "+573001234567" },
  delivery: {
    recipientName: "Ana Ruiz",
    phoneNumber: "+573001234567",
    addressLine1: "Calle 1 # 2-3",
    city: "Bogotá",
    region: "Cundinamarca",
  },
  payment: { cardToken: "card-token", cardBrand: "VISA", cardLastFour: "4242", installments: 3 },
  acceptance: { termsToken: "terms-token", personalDataToken: "personal-data-token" },
};

describe("CreateTransactionUseCase", () => {
  const charge = jest.fn<
    ReturnType<PaymentGateway["charge"]>,
    Parameters<PaymentGateway["charge"]>
  >();
  const findProduct = jest.fn();
  let unitOfWork: InMemoryUnitOfWork;
  let useCase: CreateTransactionUseCase;

  beforeEach(() => {
    charge.mockReset().mockResolvedValue(ok({ id: "gateway-1", status: "PENDING", reason: null }));
    findProduct.mockReset().mockResolvedValue(buildProduct({ priceInCents: 1_000_000, stock: 10 }));
    unitOfWork = new InMemoryUnitOfWork(10);
    useCase = new CreateTransactionUseCase(
      new GetCheckoutSummaryUseCase(
        new GetProductUseCase({
          findAll: jest.fn(),
          findById: findProduct,
          takeStock: jest.fn(),
          returnStock: jest.fn(),
        }),
        { baseFeeInCents: 300_000, deliveryFeeInCents: 990_000 },
      ),
      unitOfWork.transactions,
      unitOfWork,
      { charge, findPayment: jest.fn(), findPaymentByReference: jest.fn() },
      new FinalizeTransactionUseCase(unitOfWork.transactions, unitOfWork),
    );
  });

  const execute = async () => {
    const result = await useCase.execute(input);

    if (!result.ok) {
      throw result.error;
    }

    return result.value;
  };

  it("saves it as PENDING, with the amounts calculated here", async () => {
    const { transaction, isNew } = await execute();

    expect(isNew).toBe(true);
    expect(transaction).toMatchObject({
      status: "PENDING",
      quantity: 2,
      amounts: {
        currency: "COP",
        unitPriceInCents: 1_000_000,
        baseFeeInCents: 300_000,
        deliveryFeeInCents: 990_000,
        totalInCents: 3_290_000,
      },
      card: { brand: "VISA", lastFour: "4242", installments: 3 },
      gatewayTransactionId: "gateway-1",
    });
    expect(unitOfWork.stock).toBe(8);
  });

  it("charges the total with the reference of the transaction", async () => {
    const { transaction } = await execute();

    expect(charge).toHaveBeenCalledWith({
      reference: transaction.reference,
      amountInCents: 3_290_000,
      currency: "COP",
      customerEmail: "ana@example.com",
      cardToken: "card-token",
      installments: 3,
      acceptance: input.acceptance,
    });
  });

  it("charges after saving the transaction, and outside the unit of work", async () => {
    charge.mockImplementation(async () => {
      expect(unitOfWork.transactions.saved).toHaveLength(1);
      expect(unitOfWork.isRunning).toBe(false);

      return ok({ id: "gateway-1", status: "PENDING", reason: null });
    });

    await execute();

    expect(charge).toHaveBeenCalledTimes(1);
  });

  it.each([
    { status: "APPROVED", stock: 8 },
    { status: "DECLINED", stock: 10 },
  ] as const)("when it's $status right away, leaves $stock units", async ({ status, stock }) => {
    charge.mockResolvedValue(ok({ id: "gateway-1", status, reason: "A reason" }));

    const { transaction } = await execute();

    expect(transaction).toMatchObject({ status, statusReason: "A reason" });
    expect(transaction.gatewayTransactionId).toBe("gateway-1");
    expect(transaction.finalizedAt).toBeInstanceOf(Date);
    expect(unitOfWork.stock).toBe(stock);
  });

  it("ends in ERROR and returns the stock when the gateway rejects the request", async () => {
    charge.mockResolvedValue(err(new PaymentRejectedError("The card token has expired")));

    const { transaction } = await execute();

    expect(transaction).toMatchObject({
      status: "ERROR",
      statusReason: "The card token has expired",
    });
    expect(unitOfWork.stock).toBe(10);
  });

  it("stays PENDING and keeps the stock when the gateway doesn't answer", async () => {
    charge.mockResolvedValue(err(new PaymentGatewayUnavailableError()));

    const { transaction } = await execute();

    expect(transaction).toMatchObject({ status: "PENDING", gatewayTransactionId: null });
    expect(unitOfWork.stock).toBe(8);
  });

  it("charges once when the request is repeated, even if the product is sold out", async () => {
    const first = await execute();
    findProduct.mockResolvedValue(buildProduct({ stock: 0 }));

    const second = await execute();

    expect(second).toEqual({ transaction: first.transaction, isNew: false });
    expect(charge).toHaveBeenCalledTimes(1);
  });

  it("charges once when the same request arrives twice at the same time", async () => {
    const results = await Promise.all([execute(), execute()]);

    expect(results.filter(({ isNew }) => isNew)).toHaveLength(1);
    expect(charge).toHaveBeenCalledTimes(1);
    expect(unitOfWork.stock).toBe(8);
  });

  it("returns the saved transaction when only the tokens change", async () => {
    const first = await execute();

    const second = await useCase.execute({
      ...input,
      payment: { ...input.payment, cardToken: "another-card-token" },
      acceptance: { termsToken: "another-token", personalDataToken: "another-token" },
    });

    expect(second).toEqual(ok({ transaction: first.transaction, isNew: false }));
    expect(charge).toHaveBeenCalledTimes(1);
  });

  it("returns the saved transaction with its price when the product now costs more", async () => {
    const first = await execute();
    findProduct.mockResolvedValue(buildProduct({ priceInCents: 2_000_000 }));

    const second = await execute();

    expect(second.transaction.amounts).toEqual(first.transaction.amounts);
  });

  it("rejects the key of another purchase", async () => {
    await execute();

    await expect(useCase.execute({ ...input, quantity: 1 })).resolves.toEqual(
      err(new IdempotencyKeyReusedError(input.idempotencyKey)),
    );
    expect(charge).toHaveBeenCalledTimes(1);
    expect(unitOfWork.stock).toBe(8);
  });

  it("rejects the key of another purchase that arrives at the same time", async () => {
    const results = await Promise.all([
      useCase.execute(input),
      useCase.execute({ ...input, quantity: 1 }),
    ]);

    expect(results).toEqual([
      ok(expect.objectContaining({ isNew: true })),
      err(new IdempotencyKeyReusedError(input.idempotencyKey)),
    ]);
    expect(charge).toHaveBeenCalledTimes(1);
    expect(unitOfWork.stock).toBe(8);
  });

  it("doesn't charge when the product isn't found", async () => {
    findProduct.mockResolvedValue(null);

    await expect(useCase.execute(input)).resolves.toEqual(
      err(new ProductNotFoundError(input.productId)),
    );
    expect(charge).not.toHaveBeenCalled();
  });

  it("doesn't charge when someone else takes the last units first", async () => {
    unitOfWork.stock = 1;

    await expect(useCase.execute(input)).resolves.toEqual(
      err(new InsufficientStockError(input.productId)),
    );
    expect(unitOfWork.transactions.saved).toHaveLength(0);
    expect(charge).not.toHaveBeenCalled();
  });
});
