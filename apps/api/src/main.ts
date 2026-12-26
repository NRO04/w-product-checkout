import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";
import { apiVersioning } from "./shared/http/api-versioning";
import { secureApp } from "./shared/http/secure-app";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  secureApp(app);
  app.enableVersioning(apiVersioning);
  await app.listen(process.env.PORT ?? 3000);
}
void bootstrap();
