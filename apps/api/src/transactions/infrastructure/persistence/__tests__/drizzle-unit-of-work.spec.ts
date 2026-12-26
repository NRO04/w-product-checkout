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
import type { UnitOfWorkRepositories } from "../../../application/unit-of-work";
import { DrizzleUnitOfWork } from "../drizzle-unit-of-work";

const PRODUCT_ID = "0199c0de-0000-7000-8000-000000000001";

describe("DrizzleUnitOfWork", () => {
  // In-memory Postgres with the real migrations.
  const db = drizzle();
  const unitOfWork = new DrizzleUnitOfWork(db as unknown as NodePgDatabase);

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
  });

  afterAll(async () => {
    await db.$client.close();
  });

  const changeEverything = async ({
    customers,
    transactions,
    products,
  }: UnitOfWorkRepositories) => {
    const customerId = await customers.findOrCreate({
      fullName: "Ana Ruiz",
      email: "ana@example.com",
      phoneNumber: "+573001234567",
    });
    await transactions.create({
      idempotencyKey: "0199c0de-0000-7000-8000-000000000099",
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
      customerId,
      delivery: {
        recipientName: "Ana Ruiz",
        phoneNumber: "+573001234567",
        addressLine1: "Calle 1 # 2-3",
        city: "Bogotá",
        region: "Cundinamarca",
      },
    });
    await products.takeStock(PRODUCT_ID, 2);
  };

  const getSaved = async () => ({
    customers: await db.$count(customersTable),
    transactions: await db.$count(transactionsTable),
    deliveries: await db.$count(deliveriesTable),
    stock: (await db.select().from(productsTable))[0]?.stock,
  });

  const nothing = { customers: 0, transactions: 0, deliveries: 0, stock: 5 };

  it("saves every change when the work succeeds", async () => {
    const result = await unitOfWork.run(async (repositories) => {
      await changeEverything(repositories);

      return ok("done");
    });

    expect(result).toEqual(ok("done"));
    await expect(getSaved()).resolves.toEqual({
      customers: 1,
      transactions: 1,
      deliveries: 1,
      stock: 3,
    });
  });

  it("undoes every change and returns the error when the work fails", async () => {
    const result = await unitOfWork.run(async (repositories) => {
      await changeEverything(repositories);

      return err("no stock");
    });

    expect(result).toEqual(err("no stock"));
    await expect(getSaved()).resolves.toEqual(nothing);
  });

  it("undoes every change when something unexpected is thrown", async () => {
    const work = unitOfWork.run(async (repositories) => {
      await changeEverything(repositories);

      throw new Error("Unexpected");
    });

    await expect(work).rejects.toThrow("Unexpected");
    await expect(getSaved()).resolves.toEqual(nothing);
  });
});
