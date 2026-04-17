import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../config/prisma.service';
import { CreateTenderTypeDto } from './dto/create-tender-type.dto';
import { UpdateTenderTypeDto } from './dto/update-tender-type.dto';
import { PaginationDto } from '../common/dto/pagination.dto';

@Injectable()
export class TenderTypesService {
  constructor(private prisma: PrismaService) {}

  async create(dto: CreateTenderTypeDto) {
    const existing = await this.prisma.tenderType.findUnique({
      where: { tenderCode: dto.tenderCode },
    });
    if (existing) {
      throw new ConflictException(`Tender code ${dto.tenderCode} already exists`);
    }
    return this.prisma.tenderType.create({ data: dto });
  }

  async findAll(pagination: PaginationDto) {
    const page = pagination.page ?? 1;
    const limit = pagination.limit ?? 20;
    const sortBy = pagination.sortBy ?? 'createdAt';
    const sortOrder = (pagination.sortOrder ?? 'desc').toLowerCase() as 'asc' | 'desc';
    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      this.prisma.tenderType.findMany({
        where: { isActive: true },
        skip,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
        include: {
          _count: { select: { contracts: true } },
        },
      }),
      this.prisma.tenderType.count({ where: { isActive: true } }),
    ]);

    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findOne(id: string) {
    const tenderType = await this.prisma.tenderType.findUnique({
      where: { id },
      include: { tenderInstrumentTypes: true },
    });
    if (!tenderType) {
      throw new NotFoundException(`Tender Type with ID ${id} not found`);
    }
    return tenderType;
  }

  async update(id: string, dto: UpdateTenderTypeDto) {
    const tenderType = await this.prisma.tenderType.findUnique({ where: { id } });
    if (!tenderType) {
      throw new NotFoundException(`Tender Type with ID ${id} not found`);
    }
    return this.prisma.tenderType.update({ where: { id }, data: dto });
  }
}
