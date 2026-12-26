import { Injectable, NestMiddleware } from "@nestjs/common";
import { randomUUID } from "node:crypto";
import type { Request, Response, NextFunction } from "express";

@Injectable()
export class RequestIdMiddleware implements NestMiddleware {
  /**
   * Gives each request an id, which goes in the `x-request-id` header, the body and the logs.
   * @author Nicolas Rengifo
   */
  use(_request: Request, response: Response, next: NextFunction): void {
    const requestId = randomUUID();

    response.locals.requestId = requestId;
    response.setHeader("x-request-id", requestId);
    next();
  }
}
