import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";
import { secureApp } from "./shared/http/secure-app";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  secureApp(app);
  await app.listen(process.env.PORT ?? 3000);
}
void bootstrap();
