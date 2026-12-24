import "dotenv/config";
import { drizzle } from "drizzle-orm/node-postgres";
import { productsTable } from "../schema";
import { products } from "./products.data";

const db = drizzle(process.env.DATABASE_URL!);

async function main(): Promise<void> {
  await db.transaction(async (tx) => {
    for (const product of products) {
      // The stock isn't updated, so running this again doesn't bring back units already sold.
      const { sku: _sku, stock: _stock, ...details } = product;

      await tx
        .insert(productsTable)
        .values(product)
        .onConflictDoUpdate({ target: productsTable.sku, set: details });
    }
  });

  console.log(`Seeded ${products.length} products`);
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$client.end());
