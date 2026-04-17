import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { SlaTimerCron } from './sla-timer.cron';
import { ContractExpiryCron } from './contract-expiry.cron';
import { NotificationCleanupCron } from './notification-cleanup.cron';
import { SlaDigestCron } from './sla-digest.cron';
import { PrismaService } from '../config/prisma.service';
import { SlaModule } from '../sla/sla.module';
import { NotificationsModule } from '../notifications/notifications.module';

@Module({
  imports: [ScheduleModule.forRoot(), SlaModule, NotificationsModule],
  providers: [
    SlaTimerCron,
    ContractExpiryCron,
    NotificationCleanupCron,
    SlaDigestCron,
    PrismaService,
  ],
})
export class JobsModule {}
