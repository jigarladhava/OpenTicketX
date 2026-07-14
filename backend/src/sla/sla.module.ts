import { Module } from '@nestjs/common';
import { SlaTimerProcessor } from './sla-timer.processor';
import { SlaEventLogService } from './sla-event-log.service';
import { SlaController } from './sla.controller';
import { PrismaService } from '../config/prisma.service';
import { WorkingHoursModule } from '../working-hours/working-hours.module';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [WorkingHoursModule, NotificationsModule],
  controllers: [SlaController],
  providers: [SlaTimerProcessor, SlaEventLogService, PrismaService],
  exports: [SlaTimerProcessor, SlaEventLogService],
})
export class SlaModule {}
