import { writeFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { format } from 'prettier';
import { AppModule } from '../src/app.module';
import type { AppEnvironment } from '../src/config/environment';

async function generateOpenApi(): Promise<void> {
  const app = await NestFactory.create(AppModule, { logger: false });
  const config = app.get(ConfigService<AppEnvironment, true>);
  app.setGlobalPrefix(config.get('API_PREFIX', { infer: true }));

  const swaggerConfig = new DocumentBuilder()
    .setTitle('SnipBook API')
    .setDescription('Versioned API contract for the SnipBook platform.')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  const outputDirectory = join(process.cwd(), 'docs', 'api');

  await mkdir(outputDirectory, { recursive: true });
  const openApiJson = await format(JSON.stringify(document), {
    parser: 'json',
  });
  await writeFile(join(outputDirectory, 'openapi.json'), openApiJson, 'utf8');
  await app.close();
}

void generateOpenApi();
