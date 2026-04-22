import { Module } from '@nestjs/common';
import { StagesController } from './stages.controller';
import { StagesService } from './stages.service';
import { PrismaService } from '../config/prisma.service';

@Module({
  controllers: [StagesController],
  providers: [StagesService, PrismaService],
  exports: [StagesService],
})
export class StagesModule {}