import { MiddlewareConsumer, Module, StandardSchemaValidationPipe } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import type { ConfigType } from "@nestjs/config";
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR, APP_PIPE } from "@nestjs/core";
import { ScheduleModule } from "@nestjs/schedule";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import { CheckoutModule } from "./checkout/checkout.module";
import { checkoutConfig } from "./config/checkout.config";
import { corsConfig } from "./config/cors.config";
import { databaseConfig } from "./config/database.config";
import { paymentGatewayConfig } from "./config/payment-gateway.config";
import { proxyConfig } from "./config/proxy.config";
import { reconciliationConfig } from "./config/reconciliation.config";
import { DatabaseModule } from "./database/database.module";
import { HealthController } from "./health/health.controller";
import { ProductsModule } from "./products/products.module";
import { HttpExceptionFilter } from "./shared/http/exception.filter";
import { rateLimit } from "./shared/http/rate-limit";
import { RequestIdMiddleware } from "./shared/http/request-id.middleware";
import { ResponseInterceptor } from "./shared/http/response.interceptor";
import { TransactionsModule } from "./transactions/transactions.module";

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [
        databaseConfig,
        paymentGatewayConfig,
        checkoutConfig,
        corsConfig,
        proxyConfig,
        reconciliationConfig,
      ],
    }),
    ScheduleModule.forRootAsync({
      inject: [reconciliationConfig.KEY],
      useFactory: ({ isEnabled }: ConfigType<typeof reconciliationConfig>) => ({
        cronJobs: isEnabled,
      }),
    }),
    ThrottlerModule.forRoot(rateLimit),
    DatabaseModule,
    ProductsModule,
    CheckoutModule,
    TransactionsModule,
  ],
  controllers: [HealthController],
  providers: [
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    // Runs the schemas passed to @Query, @Body and @Param.
    { provide: APP_PIPE, useClass: StandardSchemaValidationPipe },
    { provide: APP_INTERCEPTOR, useClass: ResponseInterceptor },
    { provide: APP_FILTER, useClass: HttpExceptionFilter },
  ],
})
export class AppModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(RequestIdMiddleware).forRoutes("*");
  }
}
