import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../config/prisma.service';
import { CreateSLAProfileDto } from './dto/create-sla-profile.dto';
import { UpdateSLAProfileDto } from './dto/update-sla-profile.dto';
import { PaginationDto } from '../common/dto/pagination.dto';

@Injectable()
export class SlaProfilesService {
  constructor(private prisma: PrismaService) {}

  async create(dto: CreateSLAProfileDto) {
    const existing = await this.prisma.sLAProfile.findFirst({
      where: { profileName: dto.profileName },
    });
    if (existing) {
      throw new ConflictException(`SLA Profile "${dto.profileName}" already exists`);
    }

    const { dimensions, ...profileData } = dto;

    return this.prisma.sLAProfile.create({
      data: {
        ...profileData,
        dimensions: dimensions
          ? { create: dimensions }
          : undefined,
      },
      include: { dimensions: true },
    });
  }

  async findAll(pagination: PaginationDto) {
    const page = pagination.page ?? 1;
    const limit = pagination.limit ?? 20;
    const sortBy = pagination.sortBy ?? 'createdAt';
    const sortOrder = (pagination.sortOrder ?? 'desc').toLowerCase() as 'asc' | 'desc';
    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      this.prisma.sLAProfile.findMany({
        skip,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
        include: {
          dimensions: { orderBy: { sortOrder: 'asc' } },
          _count: { select: { contracts: true } },
        },
      }),
      this.prisma.sLAProfile.count(),
    ]);

    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findOne(id: string) {
    const profile = await this.prisma.sLAProfile.findUnique({
      where: { id },
      include: { dimensions: { orderBy: { sortOrder: 'asc' } } },
    });
    if (!profile) {
      throw new NotFoundException(`SLA Profile with ID ${id} not found`);
    }
    return profile;
  }

  async update(id: string, dto: UpdateSLAProfileDto) {
    const profile = await this.prisma.sLAProfile.findUnique({ where: { id } });
    if (!profile) {
      throw new NotFoundException(`SLA Profile with ID ${id} not found`);
    }
    return this.prisma.sLAProfile.update({
      where: { id },
      data: dto,
      include: { dimensions: true },
    });
  }

  async addDimension(profileId: string, dto: any) {
    const profile = await this.prisma.sLAProfile.findUnique({ where: { id: profileId } });
    if (!profile) {
      throw new NotFoundException(`SLA Profile with ID ${profileId} not found`);
    }
    return this.prisma.sLADimension.create({
      data: { profileId, ...dto },
    });
  }

  async updateDimension(dimensionId: string, dto: any) {
    const dimension = await this.prisma.sLADimension.findUnique({ where: { id: dimensionId } });
    if (!dimension) {
      throw new NotFoundException(`SLA Dimension with ID ${dimensionId} not found`);
    }
    return this.prisma.sLADimension.update({
      where: { id: dimensionId },
      data: dto,
    });
  }

  async removeDimension(dimensionId: string) {
    const dimension = await this.prisma.sLADimension.findUnique({ where: { id: dimensionId } });
    if (!dimension) {
      throw new NotFoundException(`SLA Dimension with ID ${dimensionId} not found`);
    }
    return this.prisma.sLADimension.delete({ where: { id: dimensionId } });
  }
}
