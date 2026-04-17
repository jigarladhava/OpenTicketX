import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../config/prisma.service';
import { CreateSiteDto } from './dto/create-site.dto';
import { UpdateSiteDto } from './dto/update-site.dto';
import { PaginationDto } from '../common/dto/pagination.dto';

@Injectable()
export class SitesService {
  constructor(private prisma: PrismaService) {}

  async create(dto: CreateSiteDto) {
    const existing = await this.prisma.siteLocation.findUnique({
      where: { siteCode: dto.siteCode },
    });
    if (existing) {
      throw new ConflictException(`Site code ${dto.siteCode} already exists`);
    }
    return this.prisma.siteLocation.create({ data: dto });
  }

  async findAll(pagination: PaginationDto, filters?: any) {
    const page = pagination.page ?? 1;
    const limit = pagination.limit ?? 20;
    const sortBy = pagination.sortBy ?? 'createdAt';
    const sortOrder = (pagination.sortOrder ?? 'desc').toLowerCase() as 'asc' | 'desc';
    const skip = (page - 1) * limit;

    const where: any = {};
    if (filters?.city) where.city = { contains: filters.city, mode: 'insensitive' };
    if (filters?.search) {
      where.OR = [
        { siteName: { contains: filters.search, mode: 'insensitive' } },
        { siteCode: { contains: filters.search, mode: 'insensitive' } },
      ];
    }

    const [data, total] = await Promise.all([
      this.prisma.siteLocation.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
        include: {
          _count: { select: { instruments: true, tickets: true } },
        },
      }),
      this.prisma.siteLocation.count({ where }),
    ]);

    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findOne(id: string) {
    const site = await this.prisma.siteLocation.findUnique({
      where: { id },
      include: { instruments: true },
    });
    if (!site) {
      throw new NotFoundException(`Site with ID ${id} not found`);
    }
    return site;
  }

  async update(id: string, dto: UpdateSiteDto) {
    const site = await this.prisma.siteLocation.findUnique({ where: { id } });
    if (!site) {
      throw new NotFoundException(`Site with ID ${id} not found`);
    }
    return this.prisma.siteLocation.update({ where: { id }, data: dto });
  }

  async findNearby(latitude: number, longitude: number, radiusKm: number = 50) {
    const sites = await this.prisma.siteLocation.findMany({
      where: { isActive: true },
    });

    return sites
      .map((site) => {
        const distance = this.calculateHaversine(
          latitude,
          longitude,
          site.latitude,
          site.longitude,
        );
        return { ...site, distanceKm: Math.round(distance * 100) / 100 };
      })
      .filter((site) => site.distanceKm <= radiusKm)
      .sort((a, b) => a.distanceKm - b.distanceKm);
  }

  private calculateHaversine(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371;
    const dLat = this.toRad(lat2 - lat1);
    const dLon = this.toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.toRad(lat1)) * Math.cos(this.toRad(lat2)) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  private toRad(deg: number): number {
    return deg * (Math.PI / 180);
  }
}
