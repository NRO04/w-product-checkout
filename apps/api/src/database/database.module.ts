import { Global, Module } from "@nestjs/common";
import type { ConfigType } from "@nestjs/config";
import { DrizzleModule } from "@nestjs/drizzle";
import { drizzle } from "drizzle-orm/node-postgres";
import { databaseConfig } from "../config/database.config";

@Global()
@Module({
  imports: [
    DrizzleModule.forRootAsync({
      inject: [databaseConfig.KEY],
      useFactory: (config: ConfigType<typeof databaseConfig>) => ({
        drizzle,
        connection: config.url,
      }),
    }),
  ],
  exports: [DrizzleModule],
})
export class DatabaseModule {}
