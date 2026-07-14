import { Module } from '@nestjs/common';
import { PenaltiesService } from './penalties.service';
import { PenaltiesController } from './penalties.controller';
import { PenaltyCalculatorProcessor } from './penalty-calculator.processor';
import { PrismaService } from '../config/prisma.service';
import { WorkingHoursModule } from '../working-hours/working-hours.module';

@Module({
  imports: [WorkingHoursModule],
  controllers: [PenaltiesController],
  providers: [PenaltiesService, PenaltyCalculatorProcessor, PrismaService],
  exports: [PenaltiesService],
})
export class PenaltiesModule {}
