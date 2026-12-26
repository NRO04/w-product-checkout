import { z } from "zod";

const metaSchema = z.object({ requestId: z.uuid(), timestamp: z.iso.datetime() });

const paginationSchema = z
  .object({ total: z.int(), limit: z.int(), offset: z.int() })
  .meta({ example: { total: 8, limit: 20, offset: 0 } });

/** What `ResponseInterceptor` sends for a single result. */
export const dataOf = <T extends z.ZodType>(data: T) => z.object({ data, meta: metaSchema });

/** What `ResponseInterceptor` sends for `Paginated`. */
export const pageOf = <T extends z.ZodType>(item: T) =>
  z.object({
    data: z.array(item),
    meta: metaSchema.extend({ pagination: paginationSchema }),
  });

/** What `HttpExceptionFilter` sends for any error. */
export const errorSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    details: z.array(z.string()).optional(),
  }),
  meta: metaSchema,
});
