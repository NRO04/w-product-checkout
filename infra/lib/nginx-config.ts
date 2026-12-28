/** Where the machine has the web app. */
export const WEB_PATH = "/opt/web";

interface NginxOptions {
  /** The browser sends the cards there. */
  paymentGatewayOrigin: string;
  apiPort: number;
}

/**
 * Serves the web app, and sends to the API what belongs to it.
 *
 * @author Nicolas Rengifo
 */
export function createNginxConfig({ paymentGatewayOrigin, apiPort }: NginxOptions): string {
  const contentSecurityPolicy = [
    "default-src 'none'",
    "script-src 'self'",
    "style-src 'self' https://fonts.googleapis.com",
    "font-src https://fonts.gstatic.com",
    "img-src 'self' data:",
    `connect-src 'self' ${paymentGatewayOrigin}`,
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");

  // The API adds its own headers, so these are only for the web app.
  const securityHeaders = `
    add_header Content-Security-Policy "${contentSecurityPolicy}" always;
    add_header Strict-Transport-Security "max-age=63072000; includeSubDomains" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-Frame-Options "DENY" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;
    add_header Permissions-Policy "camera=(), geolocation=(), microphone=()" always;`;

  return `server {
  # Both, or the example site that nginx brings answers the requests over IPv6.
  listen 80 default_server;
  listen [::]:80 default_server;
  root ${WEB_PATH};
  server_tokens off;

  gzip on;
  gzip_proxied any;
  gzip_types text/css text/javascript application/javascript application/json image/svg+xml;

  # The routes of the app aren't files, so all of them open the same page.
  location / {
    try_files $uri /index.html;
    expires -1;${securityHeaders}
  }

  # Their names change with their content.
  location /assets/ {
    try_files $uri =404;
    expires 1y;${securityHeaders}
  }

  location ~ ^/(v1/|docs|health$) {
    proxy_pass http://127.0.0.1:${apiPort};
    proxy_set_header Host $host;
    # API Gateway says who the client is, and it replaces what the client sends.
    proxy_set_header X-Forwarded-For $http_x_client_ip;
  }
}`;
}
