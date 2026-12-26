import { Controller, Get } from "@nestjs/common";

@Controller("health")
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
