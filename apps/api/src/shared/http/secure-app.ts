import type { INestApplication } from "@nestjs/common";
import type { ConfigType } from "@nestjs/config";
import { corsConfig } from "../../config/cors.config";

const TWO_YEARS_IN_SECONDS = 63_072_000;
const ONE_HOUR_IN_SECONDS = 3_600;

/**
 * Sets the security headers and CORS.
 *
 * @remarks
 * It only covers the middleware added after it.
 *
 * @param app - Application with `corsConfig` loaded.
 * @author Nicolas Rengifo
 */
export function secureApp(app: INestApplication): void {
  const { allowedOrigins } = app.get<ConfigType<typeof corsConfig>>(corsConfig.KEY);

  app.useSecurityHeaders({
    contentSecurityPolicy: {
      useDefaults: false,
      directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] },
    },
    strictTransportSecurity: { maxAge: TWO_YEARS_IN_SECONDS },
    xFrameOptions: { action: "deny" },
  });

  app.enableCors({
    origin: allowedOrigins,
    methods: ["GET", "POST"],
    allowedHeaders: ["Content-Type", "Idempotency-Key"],
    exposedHeaders: ["X-Request-Id"],
    maxAge: ONE_HOUR_IN_SECONDS,
  });
}
