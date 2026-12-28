import "dotenv/config";
import { join } from "node:path";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";

/** Creates or updates the tables where `drizzle-kit` isn't installed, like in production. */
const db = drizzle(process.env.DATABASE_URL!);

migrate(db, { migrationsFolder: join(__dirname, "migrations") })
  .then(() => console.log("The tables are up to date"))
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$client.end());
