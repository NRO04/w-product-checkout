import type { INestApplication } from "@nestjs/common";
import { setUpApiDocs } from "./api-docs";
import { apiVersioning } from "./api-versioning";
import { requestId } from "./request-id.middleware";
import { secureApp } from "./secure-app";

/**
 * Sets up everything that isn't in a module: the request id, the security, the URLs
 * and the documentation.
 *
 * @param app - Application that hasn't started yet.
 * @author Nicolas Rengifo
 */
export function setUpHttp(app: INestApplication): void {
  app.use(requestId);
  secureApp(app);
  // The web app can be in the same address, so everything of the API starts the same way.
  app.setGlobalPrefix("api");
  app.enableVersioning(apiVersioning);
  setUpApiDocs(app);
}
