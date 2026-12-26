import { Module } from "@nestjs/common";
import { CheckoutModule } from "../checkout/checkout.module";
import { CreateTransactionUseCase } from "./application/create-transaction.use-case";
import { FinalizeTransactionUseCase } from "./application/finalize-transaction.use-case";
import { GetDeliveryUseCase } from "./application/get-delivery.use-case";
import { GetTransactionUseCase } from "./application/get-transaction.use-case";
import { ReconcilePendingTransactionsUseCase } from "./application/reconcile-pending-transactions.use-case";
import { UNIT_OF_WORK } from "./application/unit-of-work";
import { PAYMENT_GATEWAY } from "./domain/payment-gateway";
import { TRANSACTION_REPOSITORY } from "./domain/transaction.repository";
import { TransactionController } from "./infrastructure/http/transaction.controller";
import { HttpPaymentGateway } from "./infrastructure/payment-gateway/http-payment-gateway";
import { DrizzleTransactionRepository } from "./infrastructure/persistence/drizzle-transaction.repository";
import { DrizzleUnitOfWork } from "./infrastructure/persistence/drizzle-unit-of-work";
import { PendingTransactionsJob } from "./infrastructure/scheduling/pending-transactions.job";

@Module({
  imports: [CheckoutModule],
  providers: [
    CreateTransactionUseCase,
    FinalizeTransactionUseCase,
    GetTransactionUseCase,
    GetDeliveryUseCase,
    ReconcilePendingTransactionsUseCase,
    PendingTransactionsJob,
    { provide: TRANSACTION_REPOSITORY, useClass: DrizzleTransactionRepository },
    { provide: UNIT_OF_WORK, useClass: DrizzleUnitOfWork },
    { provide: PAYMENT_GATEWAY, useClass: HttpPaymentGateway },
  ],
  controllers: [TransactionController],
})
export class TransactionsModule {}
