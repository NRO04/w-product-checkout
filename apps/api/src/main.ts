import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";
import { setUpHttp } from "./shared/http/set-up-http";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  setUpHttp(app);
  // Finishes the current requests and closes the database when the process is stopped.
  app.enableShutdownHooks();
  await app.listen(process.env.PORT ?? 3000);
}
void bootstrap();
