import { Module } from '@nestjs/common';
import { InstrumentsService } from './instruments.service';
import { InstrumentsController } from './instruments.controller';
import { PrismaService } from '../config/prisma.service';

@Module({
  controllers: [InstrumentsController],
  providers: [InstrumentsService, PrismaService],
  exports: [InstrumentsService],
})
export class InstrumentsModule {}
