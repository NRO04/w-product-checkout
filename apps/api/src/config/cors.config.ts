import { registerAs } from "@nestjs/config";
import { z } from "zod";

// Browsers send the origin without a path or a final slash, so anything else never matches.
const origin = z
  .string()
  .refine((value) => URL.canParse(value) && new URL(value).origin === value, {
    error: "must be an origin like https://shop.example.com, without a path or a final slash",
  });

const schema = z.object({
  CORS_ALLOWED_ORIGINS: z
    .string()
    .default("http://localhost:5173")
    .transform((value) => value.split(",").map((item) => item.trim()))
    .pipe(z.array(origin)),
});

export const corsConfig = registerAs("cors", () => {
  const env = schema.parse(process.env);

  return { allowedOrigins: env.CORS_ALLOWED_ORIGINS };
});
