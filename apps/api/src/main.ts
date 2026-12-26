import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";
import { setUpApiDocs } from "./shared/http/api-docs";
import { apiVersioning } from "./shared/http/api-versioning";
import { secureApp } from "./shared/http/secure-app";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  secureApp(app);
  app.enableVersioning(apiVersioning);
  setUpApiDocs(app);
  await app.listen(process.env.PORT ?? 3000);
}
void bootstrap();
