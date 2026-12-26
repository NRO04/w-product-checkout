import type { INestApplication } from "@nestjs/common";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import type { Request, Response } from "express";

const PATH = "docs";
const TITLE = "Product checkout API";

// Scalar shows the OpenAPI document. The hash makes the browser reject the script if it isn't exactly
// this one, so change it together with the version.
const SCALAR = {
  url: "https://cdn.jsdelivr.net/npm/@scalar/api-reference@1.89.0/dist/browser/standalone.js",
  integrity: "sha384-xe2T/vWpnA8/GyHv6E94/qAF/Ajwj9UzVI2Q5fRon0voFzu5RRIIc+3+XDsFp5zB",
};

const SCALAR_OPTIONS = {
  url: `/${PATH}-json`,
  withDefaultFonts: false,
  telemetry: false,
  hideClientButton: true,
  showDeveloperTools: "never",
  agent: { disabled: true },
  mcp: { disabled: true },
};

const PAGE = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${TITLE}</title>
  </head>
  <body>
    <div id="api-reference" data-configuration='${JSON.stringify(SCALAR_OPTIONS)}'></div>
    <script src="${SCALAR.url}" integrity="${SCALAR.integrity}" crossorigin="anonymous"></script>
  </body>
</html>
`;

// The API blocks everything, but this page needs Scalar, the styles that it adds and the API itself.
const CONTENT_SECURITY_POLICY = [
  "default-src 'none'",
  `script-src ${SCALAR.url}`,
  "style-src 'unsafe-inline'",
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
    .setTitle(TITLE)
    .setDescription(DESCRIPTION)
    .setVersion("1")
    // The same place that serves the page, so it works in any environment.
    .addServer("/")
    .build();

  // Nest only serves the document. Its own page is Swagger UI.
  SwaggerModule.setup(PATH, app, () => SwaggerModule.createDocument(app, config), { ui: false });

  app.getHttpAdapter().get(`/${PATH}`, (_request: Request, response: Response) => {
    response.setHeader("Content-Security-Policy", CONTENT_SECURITY_POLICY);
    response.type("html").send(PAGE);
  });
}
