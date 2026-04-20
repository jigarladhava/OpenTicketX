import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../config/prisma.service';
import { CreateTicketDto } from './dto/create-ticket.dto';
import { UpdateTicketDto } from './dto/update-ticket.dto';
import { PaginationDto } from '../common/dto/pagination.dto';

@Injectable()
export class TicketsService {
  constructor(private prisma: PrismaService) {}

  async create(dto: CreateTicketDto, userId: string) {
    const { instrumentIds, ...ticketData } = dto;

    const contract = await this.prisma.contract.findUnique({
      where: { id: dto.contractId },
      include: { slaProfile: { include: { dimensions: true } } },
    });
    if (!contract) {
      throw new NotFoundException(`Contract ${dto.contractId} not found`);
    }

    const slaProfileId = dto.slaProfileId ?? contract.slaProfileId ?? null;

    const ticket = await this.prisma.ticket.create({
      data: {
        ...ticketData,
        slaProfileId,
        failureTimestamp: dto.failureTimestamp ? new Date(dto.failureTimestamp) : undefined,
        createdById: userId,
        ticketNumber: await this.generateTicketNumber(),
        instruments: instrumentIds
          ? { create: instrumentIds.map((instrumentId) => ({ instrumentId })) }
          : undefined,
      },
      include: {
        contract: { select: { id: true, contractNumber: true, contractName: true } },
        vendor: { select: { id: true, vendorName: true, vendorCode: true } },
        siteLocation: { select: { id: true, siteName: true, siteCode: true } },
        assignedFieldEngineer: { select: { id: true, firstName: true, lastName: true } },
        instruments: { include: { instrument: { select: { id: true, instrumentCode: true, instrumentName: true } } } },
      },
    });

    return ticket;
  }

  async findAll(pagination: PaginationDto, filters?: any) {
    const page = pagination.page ?? 1;
    const limit = pagination.limit ?? 20;
    const sortBy = pagination.sortBy ?? 'createdAt';
    const sortOrder = (pagination.sortOrder ?? 'desc').toLowerCase() as 'asc' | 'desc';
    const skip = (page - 1) * limit;

    const where: any = {};
    if (filters?.status) {
      const raw = String(filters.status);
      if (raw.includes('!') || raw.includes(',')) {
        const parts = raw.split(',').map((s) => s.trim());
        const excluded = parts.filter((s) => s.startsWith('!')).map((s) => s.slice(1));
        const included = parts.filter((s) => !s.startsWith('!'));
        if (excluded.length > 0 && included.length === 0) {
          where.status = { notIn: excluded };
        } else if (included.length > 0 && excluded.length === 0) {
          where.status = { in: included };
        } else if (included.length > 0 && excluded.length > 0) {
          where.status = { in: included };
        }
      } else {
        where.status = raw;
      }
    }
    if (filters?.priority) where.priority = filters.priority;
    if (filters?.contractId) where.contractId = filters.contractId;
    if (filters?.vendorId) where.vendorId = filters.vendorId;
    if (filters?.siteLocationId) where.siteLocationId = filters.siteLocationId;
    if (filters?.assignedFieldEngineerId) where.assignedFieldEngineerId = filters.assignedFieldEngineerId;
    if (filters?.slaStatus) where.slaStatus = filters.slaStatus;
    if (filters?.failureType) where.failureType = filters.failureType;
    if (filters?.search) {
      where.OR = [
        { subject: { contains: filters.search, mode: 'insensitive' } },
        { ticketNumber: { contains: filters.search, mode: 'insensitive' } },
        { description: { contains: filters.search, mode: 'insensitive' } },
      ];
    }
    if (filters?.fromDate || filters?.toDate) {
      where.createdAt = {};
      if (filters.fromDate) where.createdAt.gte = new Date(filters.fromDate);
      if (filters.toDate) where.createdAt.lte = new Date(filters.toDate);
    }

    const [data, total] = await Promise.all([
      this.prisma.ticket.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
        include: {
          contract: { select: { id: true, contractNumber: true, contractName: true } },
          vendor: { select: { id: true, vendorName: true, vendorCode: true } },
          siteLocation: { select: { id: true, siteName: true, siteCode: true } },
          assignedFieldEngineer: { select: { id: true, firstName: true, lastName: true } },
          _count: { select: { siteVisits: true, proofEvidences: true, slaTimers: true } },
        },
      }),
      this.prisma.ticket.count({ where }),
    ]);

    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findOne(id: string) {
    const ticket = await this.prisma.ticket.findUnique({
      where: { id },
      include: {
        contract: { include: { tenderType: true } },
        vendor: true,
        siteLocation: true,
        assignedFieldEngineer: { select: { id: true, firstName: true, lastName: true, email: true, phone: true } },
        createdBy: { select: { id: true, firstName: true, lastName: true, email: true } },
        slaProfile: { include: { dimensions: true } },
        instruments: { include: { instrument: true } },
        slaTimers: { orderBy: { startedAt: 'asc' } },
        siteVisits: {
          include: {
            engineer: { select: { id: true, firstName: true, lastName: true } },
            _count: { select: { proofEvidences: true } },
          },
          orderBy: { createdAt: 'desc' },
        },
        ticketPenalties: {
          include: {
            penaltyCalculation: { include: { items: true } },
          },
        },
        slaEventLogs: { orderBy: { eventTimestamp: 'desc' } },
        proofEvidences: { orderBy: { createdAt: 'desc' } },
      },
    });
    if (!ticket) {
      throw new NotFoundException(`Ticket ${id} not found`);
    }
    return ticket;
  }

  async update(id: string, dto: UpdateTicketDto) {
    const ticket = await this.prisma.ticket.findUnique({ where: { id } });
    if (!ticket) {
      throw new NotFoundException(`Ticket ${id} not found`);
    }

    const { instrumentIds, ...updateData } = dto;

    if (instrumentIds) {
      await this.prisma.ticketInstrument.deleteMany({ where: { ticketId: id } });
      if (instrumentIds.length > 0) {
        await this.prisma.ticketInstrument.createMany({
          data: instrumentIds.map((instrumentId) => ({ ticketId: id, instrumentId })),
        });
      }
    }

    return this.prisma.ticket.update({
      where: { id },
      data: {
        ...updateData,
        failureTimestamp: updateData.failureTimestamp
          ? new Date(updateData.failureTimestamp)
          : undefined,
      },
      include: {
        contract: true,
        vendor: true,
        siteLocation: true,
        assignedFieldEngineer: { select: { id: true, firstName: true, lastName: true } },
        instruments: { include: { instrument: true } },
      },
    });
  }

  async getSlaTimers(ticketId: string) {
    const ticket = await this.prisma.ticket.findUnique({ where: { id: ticketId } });
    if (!ticket) throw new NotFoundException(`Ticket ${ticketId} not found`);

    return this.prisma.ticketSLATimer.findMany({
      where: { ticketId },
      orderBy: { startedAt: 'asc' },
    });
  }

  async getSlaEvents(ticketId: string, pagination: PaginationDto) {
    const ticket = await this.prisma.ticket.findUnique({ where: { id: ticketId } });
    if (!ticket) throw new NotFoundException(`Ticket ${ticketId} not found`);

    const page = pagination.page ?? 1;
    const limit = pagination.limit ?? 50;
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

    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async getAssignmentHistory(ticketId: string) {
    const ticket = await this.prisma.ticket.findUnique({ where: { id: ticketId } });
    if (!ticket) throw new NotFoundException(`Ticket ${ticketId} not found`);

    const history = await this.prisma.ticketAssignmentHistory.findMany({
      where: { ticketId },
      orderBy: { createdAt: 'desc' },
    });

    return history;
  }

  async getDashboardStats() {
    const [
      totalActive,
      totalNew,
      totalAssigned,
      slaOnTrack,
      slaWarning,
      slaBreached,
      totalResolvedThisMonth,
      byPriority,
    ] = await Promise.all([
      this.prisma.ticket.count({
        where: { status: { in: ['NEW', 'ASSIGNED', 'SITE_VISIT_STARTED', 'UNDER_RECTIFICATION', 'WAITING'] } },
      }),
      this.prisma.ticket.count({ where: { status: 'NEW' } }),
      this.prisma.ticket.count({ where: { status: 'ASSIGNED' } }),
      this.prisma.ticket.count({ where: { slaStatus: 'ON_TRACK', status: { notIn: ['CLOSED'] } } }),
      this.prisma.ticket.count({ where: { slaStatus: 'WARNING', status: { notIn: ['CLOSED'] } } }),
      this.prisma.ticket.count({ where: { slaStatus: 'BREACHED', status: { notIn: ['CLOSED'] } } }),
      this.prisma.ticket.count({
        where: {
          status: 'RESOLVED',
          resolutionTime: {
            gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
          },
        },
      }),
      this.prisma.ticket.groupBy({
        by: ['priority'],
        where: { status: { notIn: ['CLOSED', 'VERIFIED'] } },
        _count: { priority: true },
      }),
    ]);

    return {
      totalActive,
      totalNew,
      totalAssigned,
      sla: { onTrack: slaOnTrack, warning: slaWarning, breached: slaBreached },
      totalResolvedThisMonth,
      byPriority: byPriority.map((p) => ({
        priority: p.priority,
        count: p._count.priority,
      })),
    };
  }

  private async generateTicketNumber(): Promise<string> {
    const now = new Date();
    const year = now.getFullYear().toString().slice(-2);
    const month = (now.getMonth() + 1).toString().padStart(2, '0');
    const prefix = `TKT-${year}${month}-`;

    const lastTicket = await this.prisma.ticket.findFirst({
      where: { ticketNumber: { startsWith: prefix } },
      orderBy: { ticketNumber: 'desc' },
      select: { ticketNumber: true },
    });

    let seq = 1;
    if (lastTicket) {
      const lastSeq = parseInt(lastTicket.ticketNumber.split('-').pop() ?? '0', 10);
      seq = lastSeq + 1;
    }

    return `${prefix}${seq.toString().padStart(4, '0')}`;
  }
}
