import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { SlaTimerCron } from './sla-timer.cron';
import { ContractExpiryCron } from './contract-expiry.cron';
import { NotificationCleanupCron } from './notification-cleanup.cron';
import { SlaDigestCron } from './sla-digest.cron';
import { StageTimerCron } from './stage-timer.cron';
import { PrismaService } from '../config/prisma.service';
import { SlaModule } from '../sla/sla.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { WorkingHoursModule } from '../working-hours/working-hours.module';

@Module({
  imports: [ScheduleModule.forRoot(), SlaModule, NotificationsModule, WorkingHoursModule],
  providers: [
    SlaTimerCron,
    ContractExpiryCron,
    NotificationCleanupCron,
    SlaDigestCron,
    StageTimerCron,
    PrismaService,
  ],
})
export class JobsModule {}
