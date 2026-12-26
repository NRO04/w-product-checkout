import { applyDecorators } from "@nestjs/common";
import {
  ApiBadRequestResponse,
  ApiInternalServerErrorResponse,
  ApiServiceUnavailableResponse,
  ApiTooManyRequestsResponse,
} from "@nestjs/swagger";
import { errorSchema } from "./response-schemas";

/** Documents the errors that the endpoints have in common. */
export const ApiCommonErrors = () =>
  applyDecorators(
    ApiBadRequestResponse({
      description: "`VALIDATION_ERROR`: `details` says which fields are wrong",
      standardSchema: errorSchema,
    }),
    ApiTooManyRequestsResponse({
      description: "`RATE_LIMITED`: the `Retry-After` header says how many seconds to wait",
      standardSchema: errorSchema,
    }),
    ApiInternalServerErrorResponse({
      description: "`INTERNAL_SERVER_ERROR`",
      standardSchema: errorSchema,
    }),
    ApiServiceUnavailableResponse({
      description: "`SERVICE_UNAVAILABLE`: the database can't be reached",
      standardSchema: errorSchema,
    }),
  );
