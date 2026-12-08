import { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { API_KEY_HEADER } from './security/api-key.guard.js';

// Next.js frontend and the admin site (Vite dev server). Set CORS_ORIGINS to override.
const DEFAULT_CORS_ORIGINS = 'http://localhost:3000,http://localhost:5173';

export function parseCorsOrigins(value = DEFAULT_CORS_ORIGINS): string[] {
  return value
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}

export function setupApp(app: INestApplication): void {
  // No credentials: the backend reads no cookies, only headers.
  app.enableCors({ origin: parseCorsOrigins(process.env.CORS_ORIGINS) });

  // The API description is for developers only.
  if (process.env.NODE_ENV === 'production') return;

  const config = new DocumentBuilder()
    .setTitle('TranscriptAI API')
    .setVersion('0.1.0')
    // Adds the "Authorize" button, so routes can be tried from /docs.
    .addApiKey({ type: 'apiKey', name: API_KEY_HEADER, in: 'header' })
    .addSecurityRequirements('api_key')
    // The login token, for GET /auth/me.
    .addBearerAuth()
    .build();
  SwaggerModule.setup('docs', app, () =>
    SwaggerModule.createDocument(app, config),
  );
}
