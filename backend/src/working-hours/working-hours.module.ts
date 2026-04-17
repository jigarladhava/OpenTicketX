import { Module } from '@nestjs/common';
import { WorkingHoursService } from './working-hours.service';
import { WorkingHoursController } from './working-hours.controller';
import { PrismaService } from '../config/prisma.service';

@Module({
  controllers: [WorkingHoursController],
  providers: [WorkingHoursService, PrismaService],
  exports: [WorkingHoursService],
})
export class WorkingHoursModule {}
