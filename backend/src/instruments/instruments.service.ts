import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../config/prisma.service';
import { CreateInstrumentDto } from './dto/create-instrument.dto';
import { UpdateInstrumentDto } from './dto/update-instrument.dto';
import { PaginationDto } from '../common/dto/pagination.dto';

@Injectable()
export class InstrumentsService {
  constructor(private prisma: PrismaService) {}

  async create(dto: CreateInstrumentDto) {
    const existing = await this.prisma.instrument.findUnique({
      where: { instrumentCode: dto.instrumentCode },
    });
    if (existing) {
      throw new ConflictException(`Instrument code ${dto.instrumentCode} already exists`);
    }

    const data: any = { ...dto };
    if (dto.equipmentCost) {
      data.equipmentCost = dto.equipmentCost;
    }

    return this.prisma.instrument.create({ data });
  }

  async findAll(pagination: PaginationDto, filters?: any) {
    const page = pagination.page ?? 1;
    const limit = pagination.limit ?? 20;
    const sortBy = pagination.sortBy ?? 'createdAt';
    const sortOrder = (pagination.sortOrder ?? 'desc').toLowerCase() as 'asc' | 'desc';
    const skip = (page - 1) * limit;

    const where: any = {};
    if (filters?.siteLocationId) where.siteLocationId = filters.siteLocationId;
    if (filters?.instrumentType) where.instrumentType = filters.instrumentType;
    if (filters?.status) where.status = filters.status;
    if (filters?.search) {
      where.OR = [
        { instrumentName: { contains: filters.search, mode: 'insensitive' } },
        { instrumentCode: { contains: filters.search, mode: 'insensitive' } },
        { serialNumber: { contains: filters.search, mode: 'insensitive' } },
      ];
    }

    const [data, total] = await Promise.all([
      this.prisma.instrument.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
        include: {
          siteLocation: { select: { id: true, siteName: true, siteCode: true } },
        },
      }),
      this.prisma.instrument.count({ where }),
    ]);

    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findOne(id: string) {
    const instrument = await this.prisma.instrument.findUnique({
      where: { id },
      include: { siteLocation: true },
    });
    if (!instrument) {
      throw new NotFoundException(`Instrument with ID ${id} not found`);
    }
    return instrument;
  }

  async update(id: string, dto: UpdateInstrumentDto) {
    const instrument = await this.prisma.instrument.findUnique({ where: { id } });
    if (!instrument) {
      throw new NotFoundException(`Instrument with ID ${id} not found`);
    }
    return this.prisma.instrument.update({ where: { id }, data: dto });
  }

  async getHistory(id: string) {
    const instrument = await this.prisma.instrument.findUnique({ where: { id } });
    if (!instrument) {
      throw new NotFoundException(`Instrument with ID ${id} not found`);
    }

    const ticketInstruments = await this.prisma.ticketInstrument.findMany({
      where: { instrumentId: id },
      include: {
        ticket: {
          include: {
            contract: { select: { contractName: true } },
            assignedFieldEngineer: { select: { firstName: true, lastName: true } },
          },
        },
      },
      orderBy: { ticket: { createdAt: 'desc' } },
    });

    return ticketInstruments.map((ti) => ({
      ticketId: ti.ticketId,
      ticketNumber: ti.ticket.ticketNumber,
      subject: ti.ticket.subject,
      status: ti.ticket.status,
      priority: ti.ticket.priority,
      contractName: ti.ticket.contract?.contractName,
      assignedEngineer: ti.ticket.assignedFieldEngineer
        ? `${ti.ticket.assignedFieldEngineer.firstName} ${ti.ticket.assignedFieldEngineer.lastName}`
        : null,
      createdAt: ti.ticket.createdAt,
    }));
  }
}
