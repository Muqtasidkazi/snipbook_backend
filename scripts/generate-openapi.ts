import { writeFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { format } from 'prettier';
import './openapi-environment';
import { AppModule } from '../src/app.module';
import type { AppEnvironment } from '../src/config/environment';
import { createOpenApiDocument } from '../src/openapi/openapi-document';

async function generateOpenApi(): Promise<void> {
  const app = await NestFactory.create(AppModule, { logger: false });
  const config = app.get(ConfigService<AppEnvironment, true>);
  app.setGlobalPrefix(config.get('API_PREFIX', { infer: true }));

  const document = createOpenApiDocument(app);
  const outputDirectory = join(process.cwd(), 'docs', 'api');

  await mkdir(outputDirectory, { recursive: true });
  const openApiJson = await format(JSON.stringify(document), {
    parser: 'json',
  });
  await writeFile(join(outputDirectory, 'openapi.json'), openApiJson, 'utf8');
  await app.close();
}

void generateOpenApi();
