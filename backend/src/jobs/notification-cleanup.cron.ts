import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PrismaService } from '../config/prisma.service';

@Injectable()
export class NotificationCleanupCron {
  private readonly logger = new Logger(NotificationCleanupCron.name);

  constructor(private prisma: PrismaService) {}

  @Cron('0 3 * * 0')
  async handleCleanup() {
    this.logger.log('Cleaning up old read notifications...');
    try {
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const result = await this.prisma.notification.deleteMany({
        where: {
          isRead: true,
          readAt: { lt: thirtyDaysAgo },
        },
      });

      if (result.count > 0) {
        this.logger.log(`Deleted ${result.count} old read notification(s)`);
      }
    } catch (error) {
      this.logger.error('Notification cleanup failed', error);
    }
  }
}
