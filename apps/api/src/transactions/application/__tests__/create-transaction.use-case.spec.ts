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
import { InMemoryTransactionRepository } from "./in-memory-transaction.repository";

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
  let repository: InMemoryTransactionRepository;
  let useCase: CreateTransactionUseCase;

  beforeEach(() => {
    charge.mockReset().mockResolvedValue(ok({ id: "gateway-1", status: "PENDING", reason: null }));
    findProduct.mockReset().mockResolvedValue(buildProduct({ priceInCents: 1_000_000, stock: 10 }));
    repository = new InMemoryTransactionRepository(10);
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
      repository,
      { charge, findPayment: jest.fn() },
      new FinalizeTransactionUseCase(repository),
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
    expect(repository.stock).toBe(8);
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

  it("saves the transaction before charging", async () => {
    charge.mockImplementation(async () => {
      expect(repository.saved).toHaveLength(1);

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
    expect(repository.stock).toBe(stock);
  });

  it("ends in ERROR and returns the stock when the gateway rejects the request", async () => {
    charge.mockResolvedValue(err(new PaymentRejectedError("The card token has expired")));

    const { transaction } = await execute();

    expect(transaction).toMatchObject({
      status: "ERROR",
      statusReason: "The card token has expired",
    });
    expect(repository.stock).toBe(10);
  });

  it("stays PENDING and keeps the stock when the gateway doesn't answer", async () => {
    charge.mockResolvedValue(err(new PaymentGatewayUnavailableError()));

    const { transaction } = await execute();

    expect(transaction).toMatchObject({ status: "PENDING", gatewayTransactionId: null });
    expect(repository.stock).toBe(8);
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
    expect(repository.stock).toBe(8);
  });

  it("doesn't charge when the product isn't found", async () => {
    findProduct.mockResolvedValue(null);

    await expect(useCase.execute(input)).resolves.toEqual(
      err(new ProductNotFoundError(input.productId)),
    );
    expect(charge).not.toHaveBeenCalled();
  });

  it("doesn't charge when someone else takes the last units first", async () => {
    repository.stock = 1;

    await expect(useCase.execute(input)).resolves.toEqual(
      err(new InsufficientStockError(input.productId)),
    );
    expect(charge).not.toHaveBeenCalled();
  });
});
