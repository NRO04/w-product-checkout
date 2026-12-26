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
import {
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiHeader,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnprocessableEntityResponse,
} from "@nestjs/swagger";
import type { Response } from "express";
import { ApiCommonErrors } from "../../../shared/http/api-common-errors.decorator";
import { LimitPurchases } from "../../../shared/http/rate-limit";
import { dataOf, errorSchema } from "../../../shared/http/response-schemas";
import { CreateTransactionUseCase } from "../../application/create-transaction.use-case";
import { GetDeliveryUseCase } from "../../application/get-delivery.use-case";
import { GetTransactionUseCase } from "../../application/get-transaction.use-case";
import { toCreateTransactionHttpException } from "./create-transaction-http-exception";
import type { CreateTransactionDto } from "./dto/create-transaction.dto";
import { createTransactionSchema } from "./dto/create-transaction.dto";
import type { DeliveryResponseDto } from "./dto/delivery-response.dto";
import { deliveryResponseSchema, toDeliveryResponse } from "./dto/delivery-response.dto";
import type { TransactionParamsDto } from "./dto/transaction-params.dto";
import { transactionParamsSchema } from "./dto/transaction-params.dto";
import type { TransactionResponseDto } from "./dto/transaction-response.dto";
import { toTransactionResponse, transactionResponseSchema } from "./dto/transaction-response.dto";
import { IdempotencyKey } from "./idempotency-key.decorator";

@ApiTags("Transactions")
@ApiCommonErrors()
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
   * @param body - The purchase.
   * @returns 201 with the new transaction, or 200 with the saved one if the key was already used.
   * @throws HttpException - 404 `PRODUCT_NOT_FOUND`, 409 `INSUFFICIENT_STOCK`, or 422
   * `IDEMPOTENCY_KEY_REUSED`.
   * @author Nicolas Rengifo
   */
  @ApiOperation({ summary: "Buy a product and charge the card" })
  @ApiHeader({
    name: "Idempotency-Key",
    description:
      "UUID of the payment attempt. Sending the same purchase again doesn't charge twice. A different purchase needs a new one.",
    required: true,
    schema: { type: "string", format: "uuid" },
  })
  @ApiCreatedResponse({
    description: "The new transaction",
    standardSchema: dataOf(transactionResponseSchema),
  })
  @ApiOkResponse({
    description: "The saved transaction, because the key was already used",
    standardSchema: dataOf(transactionResponseSchema),
  })
  @ApiNotFoundResponse({ description: "`PRODUCT_NOT_FOUND`", standardSchema: errorSchema })
  @ApiConflictResponse({ description: "`INSUFFICIENT_STOCK`", standardSchema: errorSchema })
  @ApiUnprocessableEntityResponse({
    description: "`IDEMPOTENCY_KEY_REUSED`: the key belongs to a different purchase",
    standardSchema: errorSchema,
  })
  @LimitPurchases()
  @Post()
  async create(
    @IdempotencyKey() idempotencyKey: string,
    @Body({ schema: createTransactionSchema }) body: CreateTransactionDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<TransactionResponseDto> {
    const result = await this.createTransaction.execute({ idempotencyKey, ...body });

    if (!result.ok) {
      throw toCreateTransactionHttpException(result.error);
    }

    const { transaction, isNew } = result.value;
    response.status(isNew ? HttpStatus.CREATED : HttpStatus.OK);

    return toTransactionResponse(transaction);
  }

  /**
   * `GET /transactions/:id`: gets a transaction with the latest status of its payment.
   *
   * @returns 200 with the transaction.
   * @throws NotFoundException - 404 `TRANSACTION_NOT_FOUND` if it doesn't exist.
   * @author Nicolas Rengifo
   */
  @ApiOperation({
    summary: "Get a transaction",
    description: "While it's `PENDING`, it also asks the gateway if the payment has finished.",
  })
  @ApiOkResponse({
    description: "The transaction",
    standardSchema: dataOf(transactionResponseSchema),
  })
  @ApiNotFoundResponse({ description: "`TRANSACTION_NOT_FOUND`", standardSchema: errorSchema })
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
  @ApiOperation({ summary: "Get the status of the delivery, without the address" })
  @ApiOkResponse({ description: "The delivery", standardSchema: dataOf(deliveryResponseSchema) })
  @ApiNotFoundResponse({ description: "`TRANSACTION_NOT_FOUND`", standardSchema: errorSchema })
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
