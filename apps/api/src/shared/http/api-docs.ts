import type { INestApplication } from "@nestjs/common";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import type { NextFunction, Request, Response } from "express";

const PATH = "docs";

// The API blocks everything, but this page needs its own scripts, styles and images. Swagger UI
// also writes styles in the HTML.
const CONTENT_SECURITY_POLICY = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "connect-src 'self'",
  "frame-ancestors 'none'",
].join(";");

const DESCRIPTION = `
Every response has the result in \`data\`, or the problem in \`error\`. The amounts are in cents.

To buy something:

1. Pick a product and get its summary.
2. Exchange the card for a token with the payment gateway. The card number never comes here.
3. Create the transaction with a new \`Idempotency-Key\`.
4. Get the transaction every few seconds until it stops being \`PENDING\`.
`;

/**
 * Serves the documentation of the API in `/docs`, and its OpenAPI document in `/docs-json`.
 *
 * @remarks
 * Call it after `secureApp`, because it relaxes the content security policy of its page.
 *
 * @author Nicolas Rengifo
 */
export function setUpApiDocs(app: INestApplication): void {
  const config = new DocumentBuilder()
    .setTitle("Product checkout API")
    .setDescription(DESCRIPTION)
    .setVersion("1")
    .build();

  app.use(`/${PATH}`, (_request: Request, response: Response, next: NextFunction) => {
    response.setHeader("Content-Security-Policy", CONTENT_SECURITY_POLICY);
    next();
  });

  SwaggerModule.setup(PATH, app, () => SwaggerModule.createDocument(app, config), {
    customSiteTitle: "Product checkout API",
  });
}
