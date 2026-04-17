import { Injectable } from '@nestjs/common';
import { PrismaService } from '../config/prisma.service';

@Injectable()
export class DashboardService {
  constructor(private prisma: PrismaService) {}

  async getStats() {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - now.getDay());
    startOfWeek.setHours(0, 0, 0, 0);

    const [
      activeTickets,
      newTickets,
      assignedTickets,
      inProgressTickets,
      waitingTickets,
      resolvedToday,
      closedThisMonth,
      slaOnTrack,
      slaWarning,
      slaBreached,
      overdueTickets,
      totalVendors,
      activeContracts,
      fieldEngineersOnSite,
      ticketsByPriority,
      ticketsByStatus,
      recentTickets,
      penaltiesThisMonth,
    ] = await Promise.all([
      this.prisma.ticket.count({
        where: { status: { notIn: ['CLOSED'] } },
      }),
      this.prisma.ticket.count({ where: { status: 'NEW' } }),
      this.prisma.ticket.count({ where: { status: 'ASSIGNED' } }),
      this.prisma.ticket.count({
        where: { status: { in: ['SITE_VISIT_STARTED', 'UNDER_RECTIFICATION'] } },
      }),
      this.prisma.ticket.count({ where: { status: 'WAITING' } }),
      this.prisma.ticket.count({
        where: {
          status: 'RESOLVED',
          resolutionTime: { gte: new Date(now.getFullYear(), now.getMonth(), now.getDate()) },
        },
      }),
      this.prisma.ticket.count({
        where: { status: 'CLOSED', updatedAt: { gte: startOfMonth } },
      }),
      this.prisma.ticket.count({
        where: { slaStatus: 'ON_TRACK', status: { notIn: ['CLOSED', 'RESOLVED', 'VERIFIED'] } },
      }),
      this.prisma.ticket.count({
        where: { slaStatus: 'WARNING', status: { notIn: ['CLOSED', 'RESOLVED', 'VERIFIED'] } },
      }),
      this.prisma.ticket.count({
        where: { slaStatus: 'BREACHED', status: { notIn: ['CLOSED', 'RESOLVED', 'VERIFIED'] } },
      }),
      this.prisma.ticket.count({
        where: {
          slaStatus: 'BREACHED',
          status: { notIn: ['CLOSED', 'RESOLVED', 'VERIFIED'] },
        },
      }),
      this.prisma.vendor.count({ where: { status: 'ACTIVE' } }),
      this.prisma.contract.count({ where: { status: 'ACTIVE' } }),
      this.prisma.siteVisit.count({
        where: {
          checkInTime: { gte: startOfWeek },
          checkOutTime: null,
        },
      }),
      this.prisma.ticket.groupBy({
        by: ['priority'],
        _count: { priority: true },
        where: { status: { notIn: ['CLOSED'] } },
      }),
      this.prisma.ticket.groupBy({
        by: ['status'],
        _count: { status: true },
      }),
      this.prisma.ticket.findMany({
        where: { status: { notIn: ['CLOSED'] } },
        take: 10,
        orderBy: { createdAt: 'desc' },
        include: {
          contract: { select: { contractNumber: true } },
          vendor: { select: { vendorName: true } },
          assignedFieldEngineer: { select: { firstName: true, lastName: true } },
        },
      }),
      this.prisma.penaltyCalculation.aggregate({
        _sum: { finalPenaltyAmount: true },
        _count: true,
        where: { status: 'APPROVED', calculationDate: { gte: startOfMonth } },
      }),
    ]);

    return {
      kpis: {
        activeTickets,
        slaBreaches: slaBreached,
        pendingPenalties: penaltiesThisMonth._count,
        fieldEngineersOnSite,
      },
      tickets: {
        new: newTickets,
        assigned: assignedTickets,
        inProgress: inProgressTickets,
        waiting: waitingTickets,
        resolvedToday,
        closedThisMonth,
      },
      sla: {
        onTrack: slaOnTrack,
        warning: slaWarning,
        breached: slaBreached,
      },
      overview: {
        totalVendors,
        activeContracts,
        penaltiesThisMonth: Number(penaltiesThisMonth._sum.finalPenaltyAmount ?? 0),
      },
      byPriority: ticketsByPriority.map((t) => ({
        priority: t.priority,
        count: t._count.priority,
      })),
      byStatus: ticketsByStatus.map((t) => ({
        status: t.status,
        count: t._count.status,
      })),
      recentTickets,
    };
  }
}
