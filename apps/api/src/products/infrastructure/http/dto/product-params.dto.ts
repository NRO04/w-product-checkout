import { z } from "zod";

export const productParamsSchema = z.object({
  id: z.uuid(),
});

export type ProductParamsDto = z.infer<typeof productParamsSchema>;
