import { Module } from '@nestjs/common';
import { TenderTypesService } from './tender-types.service';
import { TenderTypesController } from './tender-types.controller';
import { PrismaService } from '../config/prisma.service';

@Module({
  controllers: [TenderTypesController],
  providers: [TenderTypesService, PrismaService],
  exports: [TenderTypesService],
})
export class TenderTypesModule {}
