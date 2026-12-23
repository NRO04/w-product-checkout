import { Module, StandardSchemaValidationPipe } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { APP_PIPE } from "@nestjs/core";
import { AppController } from "./app.controller";
import { AppService } from "./app.service";
import { databaseConfig } from "./config/database.config";
import { paymentGatewayConfig } from "./config/payment-gateway.config";
import { DatabaseModule } from "./database/database.module";
import { ProductsModule } from "./products/products.module";

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [databaseConfig, paymentGatewayConfig],
    }),
    DatabaseModule,
    ProductsModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    // Runs the schemas passed to @Query, @Body and @Param.
    { provide: APP_PIPE, useClass: StandardSchemaValidationPipe },
  ],
})
export class AppModule {}
