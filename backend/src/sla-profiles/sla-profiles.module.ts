import { Module } from '@nestjs/common';
import { SlaProfilesService } from './sla-profiles.service';
import { SlaProfilesController } from './sla-profiles.controller';
import { PrismaService } from '../config/prisma.service';

@Module({
  controllers: [SlaProfilesController],
  providers: [SlaProfilesService, PrismaService],
  exports: [SlaProfilesService],
})
export class SlaProfilesModule {}
