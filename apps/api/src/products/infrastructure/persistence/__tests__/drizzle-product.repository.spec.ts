import type { NodePgDatabase } from "drizzle-orm/node-postgres";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { type NewProductRow, productsTable } from "../../../../database/schema";
import { DrizzleProductRepository } from "../drizzle-product.repository";

const row = (sku: string, overrides: Partial<NewProductRow> = {}): NewProductRow => ({
  sku,
  name: `Product ${sku}`,
  description: "A product",
  imageUrls: [`/products/${sku}-1.webp`, `/products/${sku}-2.webp`],
  priceInCents: 18_990_000,
  stock: 5,
  ...overrides,
});

describe("DrizzleProductRepository", () => {
  // An in-memory Postgres, so the real migrations and queries run without Docker.
  const db = drizzle();
  const repository = new DrizzleProductRepository(db as unknown as NodePgDatabase);

  beforeAll(async () => {
    await migrate(db, { migrationsFolder: "src/database/migrations" });
  }, 30_000);

  beforeEach(async () => {
    await db.delete(productsTable);
  });

  afterAll(async () => {
    await db.$client.close();
  });

  it("returns one page of active products and how many there are", async () => {
    await db
      .insert(productsTable)
      .values([row("a"), row("hidden", { isActive: false }), row("b"), row("c")]);

    const first = await repository.findAll({ limit: 2, offset: 0 });
    const second = await repository.findAll({ limit: 2, offset: 2 });

    expect(first.total).toBe(3);
    expect(first.items.map(({ sku }) => sku)).toEqual(["a", "b"]);
    expect(second.total).toBe(3);
    expect(second.items.map(({ sku }) => sku)).toEqual(["c"]);
  });

  it("returns an empty page when there are no products", async () => {
    await expect(repository.findAll({ limit: 20, offset: 0 })).resolves.toEqual({
      items: [],
      total: 0,
    });
  });

  it("finds a product by its id, even if it's inactive", async () => {
    const [saved] = await db
      .insert(productsTable)
      .values(row("a", { isActive: false }))
      .returning();

    await expect(repository.findById(saved!.id)).resolves.toEqual({
      id: saved!.id,
      sku: "a",
      name: "Product a",
      description: "A product",
      imageUrls: ["/products/a-1.webp", "/products/a-2.webp"],
      priceInCents: 18_990_000,
      currency: "COP",
      stock: 5,
      isActive: false,
    });
  });

  it("returns null when the product doesn't exist", async () => {
    await expect(repository.findById("0199c0de-0000-7000-8000-000000000001")).resolves.toBeNull();
  });

  it("takes the units only when there are enough, and can return them", async () => {
    const [saved] = await db
      .insert(productsTable)
      .values(row("a", { stock: 5 }))
      .returning();
    const { id } = saved!;
    const getStock = async () => (await repository.findById(id))?.stock;

    await expect(repository.takeStock(id, 6)).resolves.toBe(false);
    await expect(getStock()).resolves.toBe(5);

    await expect(repository.takeStock(id, 5)).resolves.toBe(true);
    await expect(getStock()).resolves.toBe(0);

    await repository.returnStock(id, 2);
    await expect(getStock()).resolves.toBe(2);
  });
});
