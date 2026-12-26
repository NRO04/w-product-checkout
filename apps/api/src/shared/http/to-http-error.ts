import { HttpException, HttpStatus } from "@nestjs/common";
import { isDatabaseUnavailable } from "../../database/is-database-unavailable";
import { HttpErrorCode } from "./http-error-code";

export interface HttpError {
  status: number;
  code: string;
  message: string;
  details?: unknown;
}

/**
 * Translates any exception to the error that the client sees.
 *
 * @param exception - Anything that was thrown.
 * @returns Its status, code and message: 503 if the database can't be reached, and a generic 500
 * for unexpected errors.
 * @author Nicolas Rengifo
 */
export function toHttpError(exception: unknown): HttpError {
  if (exception instanceof HttpException) {
    return fromHttpException(exception);
  }

  if (isDatabaseUnavailable(exception)) {
    return {
      status: HttpStatus.SERVICE_UNAVAILABLE,
      code: HttpErrorCode.SERVICE_UNAVAILABLE,
      message: "The service is temporarily unavailable",
    };
  }

  return {
    status: HttpStatus.INTERNAL_SERVER_ERROR,
    code: HttpErrorCode.INTERNAL_SERVER_ERROR,
    message: "An unexpected error occurred",
  };
}

function fromHttpException(exception: HttpException): HttpError {
  const status = exception.getStatus();
  const body = exception.getResponse();

  if (typeof body === "object" && "message" in body && Array.isArray(body.message)) {
    return {
      status,
      code: HttpErrorCode.VALIDATION_ERROR,
      message: "The request is not valid",
      details: body.message,
    };
  }

  return {
    status,
    code: exception.errorCode ?? defaultCode(status),
    message: exception.message,
  };
}

function defaultCode(status: number): string {
  if (status === 404) return HttpErrorCode.ROUTE_NOT_FOUND;
  if (status === 429) return HttpErrorCode.RATE_LIMITED;
  if (status < 500) return HttpErrorCode.MALFORMED_REQUEST;

  return HttpErrorCode.INTERNAL_SERVER_ERROR;
}
