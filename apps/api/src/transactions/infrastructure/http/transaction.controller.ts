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
import { GetTransactionUseCase } from "../../application/get-transaction.use-case";
import type { CreateTransactionDto } from "./dto/create-transaction.dto";
import { createTransactionSchema } from "./dto/create-transaction.dto";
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
  ) {}

  /** Responds 201 for a new transaction and 200 if the idempotency key was already used. */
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
}
