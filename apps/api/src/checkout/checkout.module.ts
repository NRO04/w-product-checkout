import { Module } from "@nestjs/common";
import { checkoutConfig } from "../config/checkout.config";
import { ProductsModule } from "../products/products.module";
import { GetCheckoutSummaryUseCase } from "./application/get-checkout-summary.use-case";
import { CHECKOUT_FEES } from "./domain/checkout-fees";
import { CheckoutController } from "./infrastructure/http/checkout.controller";

@Module({
  imports: [ProductsModule],
  providers: [
    GetCheckoutSummaryUseCase,
    { provide: CHECKOUT_FEES, useExisting: checkoutConfig.KEY },
  ],
  exports: [GetCheckoutSummaryUseCase],
  controllers: [CheckoutController],
})
export class CheckoutModule {}
