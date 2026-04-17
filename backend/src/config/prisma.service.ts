import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);

  constructor() {
    super({
      log: [
        { emit: 'event', level: 'query' },
        { emit: 'stdout', level: 'info' },
        { emit: 'stdout', level: 'warn' },
        { emit: 'stdout', level: 'error' },
      ],
    });
  }

  async onModuleInit() {
    if (process.env.SKIP_DB_CONNECT === 'true') {
      this.logger.warn('Skipping database connect (SKIP_DB_CONNECT=true)');
      return;
    }
    await this.$connect();
    this.logger.log('Database connected');
  }

  async onModuleDestroy() {
    if (process.env.SKIP_DB_CONNECT === 'true') {
      this.logger.warn('Skipping database disconnect (SKIP_DB_CONNECT=true)');
      return;
    }
    await this.$disconnect();
    this.logger.log('Database disconnected');
  }
}
