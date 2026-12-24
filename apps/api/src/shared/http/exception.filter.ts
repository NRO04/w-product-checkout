import { type ArgumentsHost, Catch, type ExceptionFilter, Logger } from "@nestjs/common";
import { DrizzleQueryError } from "drizzle-orm";
import type { Request, Response } from "express";
import { toHttpError } from "./to-http-error";

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const request = http.getRequest<Request>();
    const response = http.getResponse<Response>();
    const requestId = response.locals.requestId;
    const { status, ...error } = toHttpError(exception);

    if (status >= 500) {
      // Drizzle's message can include customer data, so only its cause is logged.
      const cause = exception instanceof DrizzleQueryError ? exception.cause : exception;

      this.logger.error(`${request.method} ${request.path} failed (${requestId})`, cause);
    }

    response.status(status).json({
      error,
      meta: { requestId, timestamp: new Date().toISOString() },
    });
  }
}
