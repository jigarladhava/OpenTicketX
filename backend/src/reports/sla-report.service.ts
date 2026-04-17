import { Injectable } from '@nestjs/common';
import { PrismaService } from '../config/prisma.service';

@Injectable()
export class SlaReportService {
  constructor(private prisma: PrismaService) {}

  async getBreachReport(filters?: {
    contractId?: string;
    vendorId?: string;
    fromDate?: string;
    toDate?: string;
  }) {
    const where: any = { slaStatus: 'BREACHED' };
    if (filters?.contractId) where.contractId = filters.contractId;
    if (filters?.vendorId) where.vendorId = filters.vendorId;
    if (filters?.fromDate || filters?.toDate) {
      where.createdAt = {};
      if (filters.fromDate) where.createdAt.gte = new Date(filters.fromDate);
      if (filters.toDate) where.createdAt.lte = new Date(filters.toDate);
    }

    const tickets = await this.prisma.ticket.findMany({
      where,
      include: {
        contract: { select: { contractNumber: true, contractName: true } },
        vendor: { select: { vendorName: true, vendorCode: true } },
        slaTimers: { where: { status: 'BREACHED' } },
        siteLocation: { select: { siteName: true, siteCode: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    const totalBreached = tickets.length;
    const avgBreachHours =
      tickets.reduce((sum, t) => {
        const maxBreach = t.slaTimers.reduce(
          (s, timer) => s + (timer.elapsedHours - timer.targetHours), 0,
        );
        return sum + maxBreach;
      }, 0) / (totalBreached || 1);

    return {
      totalBreached,
      avgBreachHours: Math.round(avgBreachHours * 100) / 100,
      tickets,
    };
  }
}
