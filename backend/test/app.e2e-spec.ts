import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from './../src/app.module';

describe('AppController (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    process.env.SKIP_DB_CONNECT = 'true';
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe());
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('/auth/login (POST) - should validate required fields', () => {
    return request(app.getHttpServer())
      .post('/auth/login')
      .send({})
      .expect(400);
  });

  it('/vendors (GET) - should require auth', () => {
    return request(app.getHttpServer())
      .get('/vendors')
      .expect(401);
  });

  it('/tickets (GET) - should require auth', () => {
    return request(app.getHttpServer())
      .get('/tickets')
      .expect(401);
  });

  it('/contracts (GET) - should require auth', () => {
    return request(app.getHttpServer())
      .get('/contracts')
      .expect(401);
  });

  it('/dashboard/stats (GET) - should require auth', () => {
    return request(app.getHttpServer())
      .get('/dashboard/stats')
      .expect(401);
  });
});
