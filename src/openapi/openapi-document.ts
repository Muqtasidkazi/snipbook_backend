import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { identityContractModels } from '../modules/identity/contracts/identity-contract-models';

export function createOpenApiDocument(app: INestApplication) {
  const config = new DocumentBuilder()
    .setTitle('SnipBook API')
    .setDescription('Versioned API contract for the SnipBook platform.')
    .setVersion('1.0')
    .addBearerAuth()
    .build();

  return SwaggerModule.createDocument(app, config, {
    extraModels: identityContractModels,
  });
}
