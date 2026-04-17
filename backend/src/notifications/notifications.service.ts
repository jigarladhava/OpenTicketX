import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../config/prisma.service';
import { NotificationType, NotificationChannel } from '@prisma/client';
import { EmailService } from './email.service';
import { PushService } from './push.service';

@Injectable()
export class NotificationsService {
  constructor(
    private prisma: PrismaService,
    private emailService: EmailService,
    private pushService: PushService,
  ) {}

  async create(data: {
    userId: string;
    title: string;
    message: string;
    type: NotificationType;
    channel?: NotificationChannel;
    link?: string;
    metadata?: any;
  }) {
    return this.prisma.notification.create({ data });
  }

  async findForUser(userId: string, page = 1, limit = 20, unreadOnly = false) {
    const skip = (page - 1) * limit;
    const where: any = { userId };
    if (unreadOnly) where.isRead = false;

    const [data, total, unreadCount] = await Promise.all([
      this.prisma.notification.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.notification.count({ where }),
      this.prisma.notification.count({ where: { userId, isRead: false } }),
    ]);

    return {
      data,
      unreadCount,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async markAsRead(id: string, userId: string) {
    const notification = await this.prisma.notification.findFirst({
      where: { id, userId },
    });
    if (!notification) throw new NotFoundException('Notification not found');

    return this.prisma.notification.update({
      where: { id },
      data: { isRead: true, readAt: new Date() },
    });
  }

  async markAllAsRead(userId: string) {
    return this.prisma.notification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true, readAt: new Date() },
    });
  }

  async notifyTicketAssigned(ticketId: string, assigneeId: string, assignedBy: string) {
    const [ticket, assignee] = await Promise.all([
      this.prisma.ticket.findUnique({
        where: { id: ticketId },
        include: { siteLocation: true, contract: true },
      }),
      this.prisma.user.findUnique({ where: { id: assigneeId } }),
    ]);

    await this.create({
      userId: assigneeId,
      title: 'New Ticket Assigned',
      message: `You have been assigned to ticket ${ticket?.ticketNumber ?? ticketId}`,
      type: NotificationType.TICKET_ASSIGNED,
      link: `/tickets/${ticketId}`,
      metadata: { assignedBy },
    });

    if (ticket && assignee?.email) {
      await this.emailService.sendTicketAssigned(assignee.email, {
        ticketNumber: ticket.ticketNumber,
        subject: ticket.subject,
        siteName: ticket.siteLocation?.siteName ?? 'Unknown Site',
        priority: ticket.priority,
      });
    }

    await this.pushService.sendToUser(
      assigneeId,
      'New Ticket Assigned',
      `Ticket ${ticket?.ticketNumber ?? ticketId} has been assigned to you`,
      { ticketId },
    );
  }

  async notifySlaWarning(ticketId: string, dimension: string, percent: number) {
    const ticket = await this.prisma.ticket.findUnique({
      where: { id: ticketId },
      include: {
        createdBy: true,
        assignedFieldEngineer: true,
      },
    });
    if (!ticket) return;

    const recipientMap = new Map<string, { id: string; email?: string | null }>();
    recipientMap.set(ticket.createdById, {
      id: ticket.createdById,
      email: ticket.createdBy?.email,
    });
    if (ticket.assignedFieldEngineerId) {
      recipientMap.set(ticket.assignedFieldEngineerId, {
        id: ticket.assignedFieldEngineerId,
        email: ticket.assignedFieldEngineer?.email,
      });
    }

    for (const recipient of recipientMap.values()) {
      await this.create({
        userId: recipient.id,
        title: 'SLA Warning',
        message: `Ticket ${ticket.ticketNumber} SLA "${dimension}" at ${percent}%`,
        type: NotificationType.SLA_WARNING,
        link: `/tickets/${ticketId}`,
        metadata: { dimension, percent },
      });

      if (recipient.email) {
        await this.emailService.sendSlaWarningAlert(recipient.email, {
          ticketNumber: ticket.ticketNumber,
          subject: ticket.subject,
          dimension,
          percent,
        });
      }

      await this.pushService.sendToUser(
        recipient.id,
        'SLA Warning',
        `Ticket ${ticket.ticketNumber} is at ${percent}% of SLA target`,
        { ticketId, dimension, percent: String(percent) },
      );
    }
  }

  async notifySlaBreached(ticketId: string, dimension: string) {
    const ticket = await this.prisma.ticket.findUnique({
      where: { id: ticketId },
      include: {
        createdBy: true,
        assignedFieldEngineer: true,
        slaTimers: true,
      },
    });
    if (!ticket) return;

    const timer = ticket.slaTimers.find((t) => t.slaDimension === dimension);
    const elapsedHours = timer?.elapsedHours ?? 0;
    const targetHours = timer?.targetHours ?? 0;

    const recipientMap = new Map<string, { id: string; email?: string | null }>();
    recipientMap.set(ticket.createdById, {
      id: ticket.createdById,
      email: ticket.createdBy?.email,
    });
    if (ticket.assignedFieldEngineerId) {
      recipientMap.set(ticket.assignedFieldEngineerId, {
        id: ticket.assignedFieldEngineerId,
        email: ticket.assignedFieldEngineer?.email,
      });
    }

    for (const recipient of recipientMap.values()) {
      await this.create({
        userId: recipient.id,
        title: 'SLA Breached',
        message: `Ticket ${ticket.ticketNumber} SLA "${dimension}" has been breached`,
        type: NotificationType.SLA_BREACHED,
        link: `/tickets/${ticketId}`,
        metadata: { dimension },
      });

      if (recipient.email) {
        await this.emailService.sendSlaBreachAlert(recipient.email, {
          ticketNumber: ticket.ticketNumber,
          subject: ticket.subject,
          dimension,
          elapsedHours,
          targetHours,
        });
      }

      await this.pushService.sendToUser(
        recipient.id,
        'SLA Breached',
        `Ticket ${ticket.ticketNumber} has breached SLA for ${dimension}`,
        { ticketId, dimension },
      );
    }
  }
}
