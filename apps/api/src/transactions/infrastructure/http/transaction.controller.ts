import {
  Body,
  Controller,
  Get,
  HttpStatus,
  NotFoundException,
  Param,
  Post,
  Res,
} from "@nestjs/common";
import type { Response } from "express";
import { toCheckoutHttpException } from "../../../checkout/infrastructure/http/checkout-http-exception";
import { CreateTransactionUseCase } from "../../application/create-transaction.use-case";
import { GetDeliveryUseCase } from "../../application/get-delivery.use-case";
import { GetTransactionUseCase } from "../../application/get-transaction.use-case";
import type { CreateTransactionDto } from "./dto/create-transaction.dto";
import { createTransactionSchema } from "./dto/create-transaction.dto";
import type { DeliveryResponseDto } from "./dto/delivery-response.dto";
import { toDeliveryResponse } from "./dto/delivery-response.dto";
import type { TransactionParamsDto } from "./dto/transaction-params.dto";
import { transactionParamsSchema } from "./dto/transaction-params.dto";
import type { TransactionResponseDto } from "./dto/transaction-response.dto";
import { toTransactionResponse } from "./dto/transaction-response.dto";
import { IdempotencyKey } from "./idempotency-key.decorator";

@Controller("transactions")
export class TransactionController {
  constructor(
    private readonly createTransaction: CreateTransactionUseCase,
    private readonly getTransaction: GetTransactionUseCase,
    private readonly getDelivery: GetDeliveryUseCase,
  ) {}

  /**
   * `POST /transactions`: buys a product and charges the card.
   *
   * @param idempotencyKey - UUID of the payment attempt, from the `Idempotency-Key` header.
   * @param body - The purchase. It has no amounts, because the API calculates them.
   * @returns 201 with the new transaction, or 200 with the saved one if the key was already used.
   * @throws HttpException - 404 `PRODUCT_NOT_FOUND` or 409 `INSUFFICIENT_STOCK`.
   * @author Nicolas Rengifo
   */
  @Post()
  async create(
    @IdempotencyKey() idempotencyKey: string,
    @Body({ schema: createTransactionSchema }) body: CreateTransactionDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<TransactionResponseDto> {
    const result = await this.createTransaction.execute({ idempotencyKey, ...body });

    if (!result.ok) {
      throw toCheckoutHttpException(result.error);
    }

    const { transaction, isNew } = result.value;
    response.status(isNew ? HttpStatus.CREATED : HttpStatus.OK);

    return toTransactionResponse(transaction);
  }

  /**
   * `GET /transactions/:id`: gets a transaction. Repeat it while the status is `PENDING`.
   *
   * @returns 200 with the transaction.
   * @throws NotFoundException - 404 `TRANSACTION_NOT_FOUND` if it doesn't exist.
   * @author Nicolas Rengifo
   */
  @Get(":id")
  async getById(
    @Param({ schema: transactionParamsSchema }) { id }: TransactionParamsDto,
  ): Promise<TransactionResponseDto> {
    const result = await this.getTransaction.execute(id);

    if (!result.ok) {
      throw new NotFoundException(result.error.message, { errorCode: result.error.code });
    }

    return toTransactionResponse(result.value);
  }

  /**
   * `GET /transactions/:id/delivery`: gets the status of the delivery, without the address.
   *
   * @returns 200 with the delivery.
   * @throws NotFoundException - 404 `TRANSACTION_NOT_FOUND` if the transaction doesn't exist.
   * @author Nicolas Rengifo
   */
  @Get(":id/delivery")
  async getDeliveryById(
    @Param({ schema: transactionParamsSchema }) { id }: TransactionParamsDto,
  ): Promise<DeliveryResponseDto> {
    const result = await this.getDelivery.execute(id);

    if (!result.ok) {
      throw new NotFoundException(result.error.message, { errorCode: result.error.code });
    }

    return toDeliveryResponse(result.value);
  }
}
