import { randomUUID } from "node:crypto";
import type { NextFunction, Request, Response } from "express";

/**
 * Gives each request an id, which goes in the `x-request-id` header, the body and the logs.
 *
 * @remarks
 * It has to run before the body is read, so the requests that can't be read also have one.
 *
 * @author Nicolas Rengifo
 */
export function requestId(_request: Request, response: Response, next: NextFunction): void {
  const id = randomUUID();

  response.locals.requestId = id;
  response.setHeader("x-request-id", id);
  next();
}
