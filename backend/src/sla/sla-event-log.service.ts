import { Injectable } from '@nestjs/common';
import { PrismaService } from '../config/prisma.service';
import { SlaEventType } from '@prisma/client';

@Injectable()
export class SlaEventLogService {
  constructor(private prisma: PrismaService) {}

  async create(data: {
    ticketId: string;
    eventType: SlaEventType;
    slaDimension?: string;
    triggeredBySystem?: boolean;
    triggeredByUserId?: string;
    pauseReason?: string;
    elapsedHours?: number;
    remainingHours?: number;
    remarks?: string;
  }) {
    return this.prisma.sLAEventLog.create({ data });
  }

  async getTicketEvents(ticketId: string, page = 1, limit = 50) {
    const skip = (page - 1) * limit;
    const [data, total] = await Promise.all([
      this.prisma.sLAEventLog.findMany({
        where: { ticketId },
        skip,
        take: limit,
        orderBy: { eventTimestamp: 'desc' },
      }),
      this.prisma.sLAEventLog.count({ where: { ticketId } }),
    ]);
    return { data, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } };
  }
}
