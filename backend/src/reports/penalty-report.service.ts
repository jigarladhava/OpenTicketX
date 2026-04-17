import { Injectable } from '@nestjs/common';
import { PrismaService } from '../config/prisma.service';

@Injectable()
export class PenaltyReportService {
  constructor(private prismaService: PrismaService) {}

  async getSummary(filters?: {
    contractId?: string;
    vendorId?: string;
    billingCycle?: string;
  }) {
    const where: any = {};
    if (filters?.contractId) where.contractId = filters.contractId;
    if (filters?.vendorId) where.vendorId = filters.vendorId;
    if (filters?.billingCycle) where.billingCycle = filters.billingCycle;

    const penalties = await this.prismaService.penaltyCalculation.findMany({
      where,
      include: {
        items: true,
        contract: { select: { contractNumber: true, contractName: true } },
        ticket: { select: { ticketNumber: true, subject: true } },
      },
      orderBy: { calculationDate: 'desc' },
    });

    const byCycle: Record<string, { count: number; total: number; waived: number; final: number }> = {};
    for (const p of penalties) {
      if (!byCycle[p.billingCycle]) {
        byCycle[p.billingCycle] = { count: 0, total: 0, waived: 0, final: 0 };
      }
      byCycle[p.billingCycle].count++;
      byCycle[p.billingCycle].total += Number(p.totalPenaltyAmount);
      byCycle[p.billingCycle].waived += Number(p.waiverAmount);
      byCycle[p.billingCycle].final += Number(p.finalPenaltyAmount);
    }

    return {
      totalPenalties: penalties.length,
      totalAmount: penalties.reduce((s, p) => s + Number(p.totalPenaltyAmount), 0),
      totalWaived: penalties.reduce((s, p) => s + Number(p.waiverAmount), 0),
      totalFinal: penalties.reduce((s, p) => s + Number(p.finalPenaltyAmount), 0),
      byCycle,
      penalties,
    };
  }
}
