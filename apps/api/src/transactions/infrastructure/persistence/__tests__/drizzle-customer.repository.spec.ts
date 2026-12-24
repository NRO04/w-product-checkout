import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { customersTable } from "../../../../database/schema";
import type { Customer } from "../../../domain/customer";
import { DrizzleCustomerRepository } from "../drizzle-customer.repository";

describe("DrizzleCustomerRepository", () => {
  // An in-memory Postgres, so the real migrations and queries run without Docker.
  const db = drizzle();
  const repository = new DrizzleCustomerRepository(db as unknown as NodePgDatabase);
  const customer: Customer = {
    fullName: "Ana Ruiz",
    email: "ana@example.com",
    phoneNumber: "+573001234567",
  };

  beforeAll(async () => {
    await migrate(db, { migrationsFolder: "src/database/migrations" });
  }, 30_000);

  beforeEach(async () => {
    await db.delete(customersTable);
  });

  afterAll(async () => {
    await db.$client.close();
  });

  it("saves a new customer", async () => {
    const id = await repository.findOrCreate(customer);

    await expect(db.select().from(customersTable)).resolves.toMatchObject([{ ...customer, id }]);
  });

  it("reuses the customer with the same email, without changing their data", async () => {
    const id = await repository.findOrCreate(customer);

    await expect(repository.findOrCreate({ ...customer, fullName: "Someone Else" })).resolves.toBe(
      id,
    );

    await expect(db.select().from(customersTable)).resolves.toMatchObject([{ ...customer, id }]);
  });
});
