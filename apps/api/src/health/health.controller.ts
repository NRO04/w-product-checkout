import { Controller, Get, VERSION_NEUTRAL } from "@nestjs/common";

// It has no version because the infrastructure uses it, and its URL should never change.
@Controller({ path: "health", version: VERSION_NEUTRAL })
export class HealthController {
  /**
   * `GET /health`: responds 200 while the API is running. It doesn't check the database.
   * @author Nicolas Rengifo
   */
  @Get()
  check(): { status: string } {
    return { status: "ok" };
  }
}
