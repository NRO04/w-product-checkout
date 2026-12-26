import { applyDecorators } from "@nestjs/common";
import {
  ApiBadRequestResponse,
  ApiInternalServerErrorResponse,
  ApiServiceUnavailableResponse,
} from "@nestjs/swagger";
import { errorSchema } from "./response-schemas";

/** Documents the errors that any endpoint with validation and database can respond. */
export const ApiCommonErrors = () =>
  applyDecorators(
    ApiBadRequestResponse({
      description: "`VALIDATION_ERROR`: `details` says which fields are wrong",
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
