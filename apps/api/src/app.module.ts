import { MiddlewareConsumer, Module, StandardSchemaValidationPipe } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { APP_FILTER, APP_INTERCEPTOR, APP_PIPE } from "@nestjs/core";
import { AppController } from "./app.controller";
import { AppService } from "./app.service";
import { databaseConfig } from "./config/database.config";
import { paymentGatewayConfig } from "./config/payment-gateway.config";
import { DatabaseModule } from "./database/database.module";
import { ProductsModule } from "./products/products.module";
import { RequestIdMiddleware } from "./shared/http/request-id.middleware";
import { ResponseInterceptor } from "./shared/http/response.interceptor";
import { HttpExceptionFilter } from "./shared/http/exception.filter";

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
    { provide: APP_INTERCEPTOR, useClass: ResponseInterceptor },
    { provide: APP_FILTER, useClass: HttpExceptionFilter },
  ],
})
export class AppModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(RequestIdMiddleware).forRoutes("*");
  }
}
