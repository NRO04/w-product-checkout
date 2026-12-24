import {
  type CallHandler,
  type ExecutionContext,
  Injectable,
  type NestInterceptor,
} from "@nestjs/common";
import type { Response } from "express";
import { map, type Observable } from "rxjs";
import { Paginated } from "./paginated";

@Injectable()
export class ResponseInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler<unknown>): Observable<unknown> {
    const response = context.switchToHttp().getResponse<Response>();

    return next.handle().pipe(
      map((result) => {
        const meta = {
          requestId: response.locals.requestId,
          timestamp: new Date().toISOString(),
        };

        if (result instanceof Paginated) {
          return { data: result.items, meta: { ...meta, pagination: result.pagination } };
        }

        return { data: result, meta };
      }),
    );
  }
}
