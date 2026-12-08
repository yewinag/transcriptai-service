import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { setupApp } from './app.setup.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  setupApp(app);
  // 3000 is taken by the Next.js frontend.
  await app.listen(process.env.PORT ?? 3001);
}
await bootstrap();
