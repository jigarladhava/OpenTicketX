import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../config/prisma.service';
import { TicketStatus, SlaEventType } from '@prisma/client';

const VALID_TRANSITIONS: Record<TicketStatus, TicketStatus[]> = {
  [TicketStatus.NEW]: [TicketStatus.ASSIGNED],
  [TicketStatus.ASSIGNED]: [TicketStatus.SITE_VISIT_STARTED, TicketStatus.NEW],
  [TicketStatus.SITE_VISIT_STARTED]: [TicketStatus.UNDER_RECTIFICATION, TicketStatus.ASSIGNED],
  [TicketStatus.UNDER_RECTIFICATION]: [TicketStatus.WAITING, TicketStatus.RESOLVED],
  [TicketStatus.WAITING]: [TicketStatus.UNDER_RECTIFICATION],
  [TicketStatus.RESOLVED]: [TicketStatus.VERIFIED, TicketStatus.UNDER_RECTIFICATION],
  [TicketStatus.VERIFIED]: [TicketStatus.CLOSED, TicketStatus.RESOLVED],
  [TicketStatus.CLOSED]: [TicketStatus.NEW],
};

@Injectable()
export class TicketWorkflowService {
  constructor(private prisma: PrismaService) {}

  canTransition(current: TicketStatus, target: TicketStatus): boolean {
    return VALID_TRANSITIONS[current]?.includes(target) ?? false;
  }

  async transition(
    ticketId: string,
    targetStatus: TicketStatus,
    userId: string,
    reason?: string,
    assignedFieldEngineerId?: string,
  ) {
    const ticket = await this.prisma.ticket.findUnique({
      where: { id: ticketId },
      include: { contract: { include: { slaProfile: { include: { dimensions: true } } } } },
    });
    if (!ticket) {
      throw new NotFoundException(`Ticket ${ticketId} not found`);
    }

    if (!this.canTransition(ticket.status, targetStatus)) {
      throw new BadRequestException(
        `Invalid transition: ${ticket.status} → ${targetStatus}. Allowed: ${VALID_TRANSITIONS[ticket.status]?.join(', ') ?? 'none'}`,
      );
    }

    const updateData: any = { status: targetStatus };
    const slaEvents: any[] = [];
    const assignmentHistoryRecords: any[] = [];

    const oldAssignedId = ticket.assignedFieldEngineerId;

    switch (targetStatus) {
      case TicketStatus.ASSIGNED:
        if (assignedFieldEngineerId) {
          updateData.assignedFieldEngineerId = assignedFieldEngineerId;
          if (oldAssignedId && oldAssignedId !== assignedFieldEngineerId) {
            const oldUser = await this.prisma.user.findUnique({ where: { id: oldAssignedId }, select: { firstName: true, lastName: true } });
            const newUser = await this.prisma.user.findUnique({ where: { id: assignedFieldEngineerId }, select: { firstName: true, lastName: true } });
            const performedBy = await this.prisma.user.findUnique({ where: { id: userId }, select: { firstName: true, lastName: true } });
            assignmentHistoryRecords.push({
              ticketId,
              unassignedFromId: oldAssignedId,
              unassignedFromName: oldUser ? `${oldUser.firstName} ${oldUser.lastName}` : oldAssignedId,
              assignedToId: assignedFieldEngineerId,
              assignedToName: newUser ? `${newUser.firstName} ${newUser.lastName}` : assignedFieldEngineerId,
              changedById: userId,
              changedByName: performedBy ? `${performedBy.firstName} ${performedBy.lastName}` : userId,
              reason: `Reassigned during status transition: ${ticket.status} → ${targetStatus}`,
              ticketStatus: targetStatus,
            });
          } else if (!oldAssignedId) {
            const newUser = await this.prisma.user.findUnique({ where: { id: assignedFieldEngineerId }, select: { firstName: true, lastName: true } });
            const performedBy = await this.prisma.user.findUnique({ where: { id: userId }, select: { firstName: true, lastName: true } });
            assignmentHistoryRecords.push({
              ticketId,
              assignedToId: assignedFieldEngineerId,
              assignedToName: newUser ? `${newUser.firstName} ${newUser.lastName}` : assignedFieldEngineerId,
              changedById: userId,
              changedByName: performedBy ? `${performedBy.firstName} ${performedBy.lastName}` : userId,
              reason: `Assigned during status transition: ${ticket.status} → ${targetStatus}`,
              ticketStatus: targetStatus,
            });
          }
        }
        if (ticket.contract?.slaProfile) {
          await this.createSlaTimers(ticketId, ticket.contract.slaProfile.dimensions);
          slaEvents.push({
            ticketId,
            eventType: SlaEventType.TIMER_STARTED,
            triggeredByUserId: userId,
            remarks: `SLA timers started (${ticket.contract.slaProfile.dimensions.length} dimensions)`,
          });
        }
        break;

      case TicketStatus.SITE_VISIT_STARTED:
        break;

      case TicketStatus.UNDER_RECTIFICATION:
        if (ticket.status === TicketStatus.WAITING) {
          updateData.isSlaPaused = false;
          updateData.pauseReason = null;
          if (ticket.pauseStartTime) {
            const pauseDuration =
              (Date.now() - new Date(ticket.pauseStartTime).getTime()) / (1000 * 60 * 60);
            updateData.totalPauseDuration = ticket.totalPauseDuration + pauseDuration;
          }
          updateData.pauseStartTime = null;
          slaEvents.push({
            ticketId,
            eventType: SlaEventType.TIMER_RESUMED,
            triggeredByUserId: userId,
            remarks: reason ?? 'SLA resumed from WAITING state',
          });
        }
        break;

      case TicketStatus.WAITING:
        updateData.isSlaPaused = true;
        updateData.pauseReason = reason ?? 'No reason provided';
        updateData.pauseStartTime = new Date();
        slaEvents.push({
          ticketId,
          eventType: SlaEventType.TIMER_PAUSED,
          triggeredByUserId: userId,
          pauseReason: reason,
          remarks: 'Ticket moved to WAITING, SLA paused',
        });
        break;

      case TicketStatus.RESOLVED:
        updateData.resolutionTime = new Date();
        slaEvents.push({
          ticketId,
          eventType: SlaEventType.TIMER_STOPPED,
          triggeredByUserId: userId,
          remarks: 'Ticket resolved, SLA timers stopped',
        });
        break;

      case TicketStatus.VERIFIED:
        break;

      case TicketStatus.CLOSED:
        break;

      case TicketStatus.NEW:
        if (ticket.status === TicketStatus.CLOSED) {
          updateData.isSlaPaused = false;
          updateData.pauseReason = null;
          updateData.pauseStartTime = null;
          updateData.totalPauseDuration = 0;
          updateData.slaStatus = 'ON_TRACK';
          updateData.resolutionTime = null;
          updateData.rootCause = null;
          updateData.correctiveAction = null;
          updateData.assignedFieldEngineerId = null;
        }
        slaEvents.push({
          ticketId,
          eventType: SlaEventType.STATUS_CHANGED,
          triggeredByUserId: userId,
          remarks: reason ?? `Ticket reopened from ${ticket.status}`,
        });
        break;
    }

    if (targetStatus !== TicketStatus.NEW || ticket.status !== TicketStatus.CLOSED) {
      slaEvents.push({
        ticketId,
        eventType: SlaEventType.STATUS_CHANGED,
        triggeredByUserId: userId,
        remarks: `Status changed: ${ticket.status} → ${targetStatus}${reason ? `. Reason: ${reason}` : ''}`,
      });
    }

    const [updatedTicket] = await this.prisma.$transaction([
      this.prisma.ticket.update({
        where: { id: ticketId },
        data: updateData,
        include: {
          contract: true,
          vendor: true,
          siteLocation: true,
          assignedFieldEngineer: { select: { id: true, firstName: true, lastName: true, email: true } },
          instruments: { include: { instrument: true } },
          slaTimers: true,
        },
      }),
      ...(slaEvents.length > 0
        ? [this.prisma.sLAEventLog.createMany({ data: slaEvents })]
        : []),
      ...(assignmentHistoryRecords.length > 0
        ? [this.prisma.ticketAssignmentHistory.createMany({ data: assignmentHistoryRecords })]
        : []),
    ]);

    return updatedTicket;
  }

  async createSlaTimers(
    ticketId: string,
    dimensions: { id: string; dimensionName: string; targetHours: number }[],
  ) {
    if (!dimensions || dimensions.length === 0) return [];

    return this.prisma.ticketSLATimer.createMany({
      data: dimensions.map((dim) => ({
        ticketId,
        slaDimension: dim.dimensionName,
        targetHours: dim.targetHours,
        remainingHours: dim.targetHours,
      })),
    });
  }

  async pauseSla(ticketId: string, userId: string, reason: string) {
    const ticket = await this.prisma.ticket.findUnique({ where: { id: ticketId } });
    if (!ticket) throw new NotFoundException(`Ticket ${ticketId} not found`);
    if (ticket.isSlaPaused) throw new BadRequestException('SLA is already paused');
    if (ticket.status === TicketStatus.CLOSED || ticket.status === TicketStatus.RESOLVED) {
      throw new BadRequestException('Cannot pause SLA on a closed/resolved ticket');
    }

    await this.prisma.$transaction([
      this.prisma.ticket.update({
        where: { id: ticketId },
        data: {
          isSlaPaused: true,
          pauseReason: reason,
          pauseStartTime: new Date(),
        },
      }),
      this.prisma.sLAEventLog.create({
        data: {
          ticketId,
          eventType: SlaEventType.TIMER_PAUSED,
          triggeredByUserId: userId,
          pauseReason: reason,
          remarks: 'SLA manually paused',
        },
      }),
      this.prisma.ticketSLATimer.updateMany({
        where: { ticketId, isPaused: false },
        data: { isPaused: true, pausedAt: new Date() },
      }),
    ]);

    return { message: 'SLA paused successfully' };
  }

  async resumeSla(ticketId: string, userId: string, reason?: string) {
    const ticket = await this.prisma.ticket.findUnique({ where: { id: ticketId } });
    if (!ticket) throw new NotFoundException(`Ticket ${ticketId} not found`);
    if (!ticket.isSlaPaused) throw new BadRequestException('SLA is not paused');

    const pauseDuration = ticket.pauseStartTime
      ? (Date.now() - new Date(ticket.pauseStartTime).getTime()) / (1000 * 60 * 60)
      : 0;

    await this.prisma.$transaction([
      this.prisma.ticket.update({
        where: { id: ticketId },
        data: {
          isSlaPaused: false,
          pauseReason: null,
          pauseStartTime: null,
          totalPauseDuration: ticket.totalPauseDuration + pauseDuration,
        },
      }),
      this.prisma.sLAEventLog.create({
        data: {
          ticketId,
          eventType: SlaEventType.TIMER_RESUMED,
          triggeredByUserId: userId,
          remarks: reason ?? 'SLA manually resumed',
        },
      }),
      this.prisma.ticketSLATimer.updateMany({
        where: { ticketId, isPaused: true },
        data: { isPaused: false, pausedAt: null, lastUpdatedAt: new Date() },
      }),
    ]);

    return { message: 'SLA resumed successfully' };
  }
}
