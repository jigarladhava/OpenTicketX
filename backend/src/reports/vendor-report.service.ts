import { Injectable } from '@nestjs/common';
import { PrismaService } from '../config/prisma.service';

@Injectable()
export class VendorReportService {
  constructor(private prismaService: PrismaService) {}

  async getPerformance(vendorId?: string) {
    const where: any = {};
    if (vendorId) where.vendorId = vendorId;

    const vendors = await this.prismaService.vendor.findMany({
      where: vendorId ? { id: vendorId } : {},
      include: {
        tickets: {
          select: {
            id: true,
            status: true,
            slaStatus: true,
            priority: true,
            createdAt: true,
            resolutionTime: true,
          },
        },
        contracts: {
          select: {
            id: true,
            contractNumber: true,
            status: true,
            penaltyCalculations: {
              select: { finalPenaltyAmount: true, status: true },
            },
          },
        },
      },
    });

    return vendors.map((v) => {
      const totalTickets = v.tickets.length;
      const closedTickets = v.tickets.filter((t) => t.status === 'CLOSED' || t.status === 'VERIFIED').length;
      const breachedTickets = v.tickets.filter((t) => t.slaStatus === 'BREACHED').length;
      const resolvedTickets = v.tickets.filter((t) => t.resolutionTime);
      const avgResolutionHours =
        resolvedTickets.length > 0
          ? resolvedTickets.reduce((sum, t) => {
              return sum + (new Date(t.resolutionTime!).getTime() - new Date(t.createdAt).getTime()) / (1000 * 60 * 60);
            }, 0) / resolvedTickets.length
          : 0;

      const totalPenalties = v.contracts.reduce(
        (sum, c) =>
          sum + c.penaltyCalculations.reduce((s, p) => s + Number(p.finalPenaltyAmount), 0),
        0,
      );

      return {
        vendorId: v.id,
        vendorName: v.vendorName,
        vendorCode: v.vendorCode,
        totalTickets,
        closedTickets,
        breachedTickets,
        avgResolutionHours: Math.round(avgResolutionHours * 100) / 100,
        totalPenalties,
        resolutionRate: totalTickets > 0 ? Math.round((closedTickets / totalTickets) * 100) : 0,
        slaComplianceRate:
          totalTickets > 0 ? Math.round(((totalTickets - breachedTickets) / totalTickets) * 100) : 100,
      };
    });
  }
}
