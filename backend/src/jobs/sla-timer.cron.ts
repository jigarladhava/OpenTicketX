import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../config/prisma.service';
import { SlaTimerProcessor } from '../sla/sla-timer.processor';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class SlaTimerCron {
  private readonly logger = new Logger(SlaTimerCron.name);

  constructor(
    private slaTimerProcessor: SlaTimerProcessor,
  ) {}

  @Cron('* * * * *')
  async handleSlaTimerUpdate() {
    this.logger.debug('Running SLA timer update...');
    try {
      const result = await this.slaTimerProcessor.processAllActiveTimers();
      if (result.ticketsProcessed > 0) {
        this.logger.log(`SLA timers: ${result.ticketsProcessed} tickets, ${result.totalBreaches} breaches, ${result.totalWarnings} warnings`);
      }
    } catch (error) {
      this.logger.error('SLA timer update failed', error);
    }
  }
}
