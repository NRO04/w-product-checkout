import { Global, Module } from "@nestjs/common";
import type { ConfigType } from "@nestjs/config";
import { DrizzleModule } from "@nestjs/drizzle";
import { drizzle } from "drizzle-orm/node-postgres";
import { databaseConfig } from "../config/database.config";

const CONNECTION_TIMEOUT_IN_MS = 5_000;

@Global()
@Module({
  imports: [
    DrizzleModule.forRootAsync({
      inject: [databaseConfig.KEY],
      useFactory: (config: ConfigType<typeof databaseConfig>) => ({
        drizzle,
        connection: {
          connectionString: config.url,
          connectionTimeoutMillis: CONNECTION_TIMEOUT_IN_MS,
        },
      }),
    }),
  ],
  exports: [DrizzleModule],
})
export class DatabaseModule {}
