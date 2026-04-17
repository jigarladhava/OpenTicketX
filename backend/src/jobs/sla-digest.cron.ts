import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PrismaService } from '../config/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';
import { NotificationType } from '@prisma/client';

@Injectable()
export class SlaDigestCron {
  private readonly logger = new Logger(SlaDigestCron.name);

  constructor(
    private prisma: PrismaService,
    private notificationsService: NotificationsService,
  ) {}

  @Cron('0 9 * * *')
  async handleSlaDigest() {
    this.logger.log('Generating SLA digest notifications...');
    try {
      const breachedTickets = await this.prisma.ticket.findMany({
        where: {
          slaStatus: 'BREACHED',
          status: { notIn: ['CLOSED', 'RESOLVED', 'VERIFIED'] },
        },
        include: {
          assignedFieldEngineer: true,
          contract: true,
        },
      });

      const warningTickets = await this.prisma.ticket.findMany({
        where: {
          slaStatus: 'WARNING',
          status: { notIn: ['CLOSED', 'RESOLVED', 'VERIFIED'] },
        },
      });

      const admins = await this.prisma.user.findMany({
        where: {
          isActive: true,
          roles: { some: { role: { in: ['SUPER_ADMIN', 'ADMIN', 'MANAGER'] } } },
        },
      });

      for (const admin of admins) {
        await this.notificationsService.create({
          userId: admin.id,
          title: 'Daily SLA Digest',
          message: `${breachedTickets.length} breached, ${warningTickets.length} warning tickets require attention`,
          type: NotificationType.GENERAL,
          link: '/sla',
          metadata: { breached: breachedTickets.length, warnings: warningTickets.length },
        });
      }

      this.logger.log(`Sent SLA digest to ${admins.length} admin(s): ${breachedTickets.length} breached, ${warningTickets.length} warnings`);
    } catch (error) {
      this.logger.error('SLA digest generation failed', error);
    }
  }
}
