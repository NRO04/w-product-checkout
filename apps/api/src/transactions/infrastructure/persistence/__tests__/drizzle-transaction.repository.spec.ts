import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import {
  customersTable,
  deliveriesTable,
  productsTable,
  transactionsTable,
} from "../../../../database/schema";
import { err, ok } from "../../../../shared/result";
import type { FinalTransactionStatus, Transaction } from "../../../domain/transaction";
import { TransactionAlreadyFinalizedError } from "../../../domain/transaction-already-finalized.error";
import type { NewTransaction } from "../../../domain/transaction.repository";
import { DrizzleTransactionRepository } from "../drizzle-transaction.repository";

const PRODUCT_ID = "0199c0de-0000-7000-8000-000000000001";
const MISSING_ID = "0199c0de-0000-7000-8000-000000000002";
const KEY = "0199c0de-0000-7000-8000-000000000099";
const CUSTOMER_ID = "0199c0de-0000-7000-8000-000000000003";

const newTransaction = (overrides: Partial<NewTransaction> = {}): NewTransaction => ({
  idempotencyKey: KEY,
  requestHash: "request-hash",
  reference: "reference-1",
  productId: PRODUCT_ID,
  quantity: 2,
  amounts: {
    currency: "COP",
    unitPriceInCents: 1_000_000,
    baseFeeInCents: 300_000,
    deliveryFeeInCents: 990_000,
    totalInCents: 3_290_000,
  },
  card: { brand: "VISA", lastFour: "4242", installments: 3 },
  customerId: CUSTOMER_ID,
  delivery: {
    recipientName: "Ana Ruiz",
    phoneNumber: "+573001234567",
    addressLine1: "Calle 1 # 2-3",
    city: "Bogotá",
    region: "Cundinamarca",
  },
  ...overrides,
});

describe("DrizzleTransactionRepository", () => {
  // In-memory Postgres with the real migrations.
  const db = drizzle();
  const repository = new DrizzleTransactionRepository(db as unknown as NodePgDatabase);

  beforeAll(async () => {
    await migrate(db, { migrationsFolder: "src/database/migrations" });
  }, 30_000);

  beforeEach(async () => {
    await db.delete(deliveriesTable);
    await db.delete(transactionsTable);
    await db.delete(customersTable);
    await db.delete(productsTable);
    await db.insert(productsTable).values({
      id: PRODUCT_ID,
      sku: "a",
      name: "Product a",
      description: "A product",
      imageUrls: ["/products/a-1.webp"],
      priceInCents: 1_000_000,
      stock: 5,
    });
    await db.insert(customersTable).values({
      id: CUSTOMER_ID,
      fullName: "Ana Ruiz",
      email: "ana@example.com",
      phoneNumber: "+573001234567",
    });
  });

  afterAll(async () => {
    await db.$client.close();
  });

  const finalize = (transaction: Transaction, status: FinalTransactionStatus) => {
    const result = transaction.finalize({ status, reason: "A reason", finalizedAt: new Date() });

    if (!result.ok) {
      throw result.error;
    }

    return result.value;
  };

  describe("find", () => {
    it("finds a transaction by its id and by its idempotency key", async () => {
      const { transaction } = await repository.create(newTransaction());

      await expect(repository.findById(transaction.id)).resolves.toEqual(transaction);
      await expect(repository.findByIdempotencyKey(KEY)).resolves.toEqual({
        transaction,
        requestHash: "request-hash",
      });
    });

    it("returns null when it doesn't exist", async () => {
      await expect(repository.findById(MISSING_ID)).resolves.toBeNull();
      await expect(repository.findByIdempotencyKey(KEY)).resolves.toBeNull();
    });
  });

  describe("findDelivery", () => {
    it("finds the delivery of a transaction, without the address", async () => {
      const { transaction } = await repository.create(newTransaction());

      await expect(repository.findDelivery(transaction.id)).resolves.toEqual({
        id: expect.any(String),
        transactionId: transaction.id,
        status: "PENDING",
      });
    });

    it("returns null when the transaction doesn't exist", async () => {
      await expect(repository.findDelivery(MISSING_ID)).resolves.toBeNull();
    });
  });

  describe("create", () => {
    it("saves the transaction and its delivery as PENDING", async () => {
      const { reference, productId, quantity, amounts, card, delivery } = newTransaction();

      const { transaction, isNew } = await repository.create(newTransaction());

      expect(isNew).toBe(true);
      expect(transaction).toEqual({
        id: expect.any(String),
        reference,
        productId,
        quantity,
        amounts,
        card,
        status: "PENDING",
        statusReason: null,
        gatewayTransactionId: null,
        createdAt: expect.any(Date),
        finalizedAt: null,
      });
      await expect(db.select().from(deliveriesTable)).resolves.toMatchObject([
        { ...delivery, transactionId: transaction.id, status: "PENDING" },
      ]);
    });

    it("doesn't save the transaction when its delivery can't be saved", async () => {
      const delivery = { ...newTransaction().delivery, city: null as unknown as string };

      await expect(repository.create(newTransaction({ delivery }))).rejects.toThrow();

      await expect(db.$count(transactionsTable)).resolves.toBe(0);
    });

    it("returns the saved transaction and its hash when the key is repeated", async () => {
      const first = await repository.create(newTransaction());

      const second = await repository.create(
        newTransaction({ reference: "reference-2", requestHash: "another-hash" }),
      );

      expect(second).toEqual({
        transaction: first.transaction,
        requestHash: "request-hash",
        isNew: false,
      });
      await expect(db.$count(deliveriesTable)).resolves.toBe(1);
    });
  });

  describe("findPendingIds", () => {
    const createMany = async (count: number) => {
      const ids: string[] = [];

      for (let index = 1; index <= count; index += 1) {
        const { transaction } = await repository.create(
          newTransaction({
            idempotencyKey: `0199c0de-0000-7000-8000-0000000001${String(index).padStart(2, "0")}`,
            reference: `reference-${index}`,
          }),
        );
        ids.push(transaction.id);
      }

      return ids;
    };
    const inOneMinute = () => new Date(Date.now() + 60_000);

    it("finds them in pages, from the oldest to the newest", async () => {
      const [first, second, third] = await createMany(3);

      const page = await repository.findPendingIds({ createdBefore: inOneMinute(), limit: 2 });
      const nextPage = await repository.findPendingIds({
        createdBefore: inOneMinute(),
        after: second,
        limit: 2,
      });

      expect(page).toEqual([first, second]);
      expect(nextPage).toEqual([third]);
    });

    it("leaves out the recent ones", async () => {
      await createMany(1);
      const oneMinuteAgo = new Date(Date.now() - 60_000);

      await expect(
        repository.findPendingIds({ createdBefore: oneMinuteAgo, limit: 5 }),
      ).resolves.toEqual([]);
    });

    it("leaves out the ones with a final status", async () => {
      const { transaction } = await repository.create(newTransaction());
      await repository.saveFinalized(finalize(transaction, "APPROVED"));

      await expect(
        repository.findPendingIds({ createdBefore: inOneMinute(), limit: 5 }),
      ).resolves.toEqual([]);
    });
  });

  describe("saveGatewayTransactionId", () => {
    it("saves the id that the gateway gave to the payment", async () => {
      const { transaction } = await repository.create(newTransaction());

      const saved = await repository.saveGatewayTransactionId(transaction.id, "gateway-1");

      expect(saved).toMatchObject({ id: transaction.id, gatewayTransactionId: "gateway-1" });
      await expect(repository.findById(transaction.id)).resolves.toEqual(saved);
    });

    it("fails when the transaction doesn't exist", async () => {
      await expect(repository.saveGatewayTransactionId(MISSING_ID, "gateway-1")).rejects.toThrow(
        MISSING_ID,
      );
    });
  });

  describe("saveFinalized", () => {
    it.each([
      { status: "APPROVED", deliveryStatus: "CONFIRMED" },
      { status: "DECLINED", deliveryStatus: "CANCELLED" },
      { status: "VOIDED", deliveryStatus: "CANCELLED" },
      { status: "ERROR", deliveryStatus: "CANCELLED" },
    ] as const)(
      "when it's $status, the delivery is $deliveryStatus",
      async ({ status, deliveryStatus }) => {
        const { transaction } = await repository.create(newTransaction());
        const finalized = finalize(transaction, status);

        await expect(repository.saveFinalized(finalized)).resolves.toEqual(ok(finalized));

        await expect(repository.findById(transaction.id)).resolves.toEqual(finalized);
        await expect(db.select().from(deliveriesTable)).resolves.toMatchObject([
          { status: deliveryStatus },
        ]);
      },
    );

    it("fails and keeps the first result when it's finalized twice", async () => {
      const { transaction } = await repository.create(newTransaction());
      const declined = finalize(transaction, "DECLINED");
      await repository.saveFinalized(declined);

      await expect(repository.saveFinalized(finalize(transaction, "APPROVED"))).resolves.toEqual(
        err(new TransactionAlreadyFinalizedError(transaction.id)),
      );

      await expect(repository.findById(transaction.id)).resolves.toEqual(declined);
      await expect(db.select().from(deliveriesTable)).resolves.toMatchObject([
        { status: "CANCELLED" },
      ]);
    });
  });
});
