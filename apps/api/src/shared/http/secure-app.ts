import type { INestApplication } from "@nestjs/common";
import type { ConfigType } from "@nestjs/config";
import { corsConfig } from "../../config/cors.config";
import { proxyConfig } from "../../config/proxy.config";

const TWO_YEARS_IN_SECONDS = 63_072_000;
const ONE_HOUR_IN_SECONDS = 3_600;

/**
 * Sets the security headers, CORS and the proxies that can say the IP of the client.
 *
 * @remarks
 * It only covers the middleware added after it.
 *
 * @param app - Application with `corsConfig` and `proxyConfig` loaded.
 * @author Nicolas Rengifo
 */
export function secureApp(app: INestApplication): void {
  const { allowedOrigins } = app.get<ConfigType<typeof corsConfig>>(corsConfig.KEY);
  const { trustedProxies } = app.get<ConfigType<typeof proxyConfig>>(proxyConfig.KEY);

  app.getHttpAdapter().getInstance().set("trust proxy", trustedProxies);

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
    exposedHeaders: ["X-Request-Id", "Retry-After"],
    maxAge: ONE_HOUR_IN_SECONDS,
  });
}
