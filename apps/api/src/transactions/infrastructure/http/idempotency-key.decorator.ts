import { BadRequestException, createParamDecorator, type ExecutionContext } from "@nestjs/common";
import type { Request } from "express";
import { z } from "zod";

const schema = z.uuid();

/** Reads the `Idempotency-Key` header. Nest can't validate a header with a schema. */
export const IdempotencyKey = createParamDecorator((_data: unknown, context: ExecutionContext) => {
  const request = context.switchToHttp().getRequest<Request>();
  const key = schema.safeParse(request.header("idempotency-key"));

  if (!key.success) {
    throw new BadRequestException(["Idempotency-Key header: must be a UUID"]);
  }

  return key.data;
});
