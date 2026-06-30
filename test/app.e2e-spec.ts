import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types';
import type { ApiFailure } from './../src/common/http/api-contracts';
import { AppModule } from './../src/app.module';

describe('Backend foundation (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api/v1');
    await app.init();
  });

  it('returns the liveness envelope and propagates a safe request ID', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/v1/health/live')
      .set('x-request-id', 'test-request-123')
      .expect(200)
      .expect('x-request-id', 'test-request-123');

    expect(response.body).toEqual({
      success: true,
      data: { status: 'ok' },
      requestId: 'test-request-123',
    });
  });

  it('normalizes not-found errors', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/v1/not-a-route')
      .expect(404);
    const body = response.body as unknown as ApiFailure;

    expect(body.success).toBe(false);
    expect(body.error.code).toBe('NOT_FOUND');
    expect(body.requestId).toEqual(expect.any(String));
  });

  afterAll(async () => {
    await app.close();
  });
});
