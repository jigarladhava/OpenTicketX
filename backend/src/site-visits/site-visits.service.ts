import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../config/prisma.service';
import { GeoFenceService } from './geo-fence.service';
import { CreateSiteVisitDto } from './dto/create-site-visit.dto';
import { UpdateSiteVisitDto } from './dto/update-site-visit.dto';
import { CheckInDto } from './dto/check-in.dto';
import { CheckOutDto } from './dto/check-out.dto';
import { PaginationDto } from '../common/dto/pagination.dto';

@Injectable()
export class SiteVisitsService {
  constructor(
    private prisma: PrismaService,
    private geoFenceService: GeoFenceService,
  ) {}

  async create(dto: CreateSiteVisitDto, userId: string) {
    const ticket = await this.prisma.ticket.findUnique({
      where: { id: dto.ticketId },
      include: { siteLocation: true },
    });
    if (!ticket) throw new NotFoundException(`Ticket ${dto.ticketId} not found`);

    const engineerId = dto.engineerId ?? userId;

    if (dto.checkInLat != null && dto.checkInLng != null && ticket.siteLocation) {
      const geoResult = this.geoFenceService.isWithinGeofence(
        dto.checkInLat,
        dto.checkInLng,
        ticket.siteLocation.latitude,
        ticket.siteLocation.longitude,
        ticket.siteLocation.geoFenceRadius,
      );

      if (!geoResult.isValid && !dto.geoOverrideReason) {
        throw new BadRequestException(
          `Check-in location is ${Math.round(geoResult.distance)}m from site (radius: ${ticket.siteLocation.geoFenceRadius}m). Provide geoOverrideReason to override.`,
        );
      }

      return this.prisma.siteVisit.create({
        data: {
          ticketId: dto.ticketId,
          engineerId,
          checkInTime: dto.checkInTime ? new Date(dto.checkInTime) : new Date(),
          checkInLat: dto.checkInLat,
          checkInLng: dto.checkInLng,
          isWithinGeofence: geoResult.isValid,
          geoOverrideReason: !geoResult.isValid ? dto.geoOverrideReason : null,
          workPerformed: dto.workPerformed,
          partsUsed: dto.partsUsed,
          nextAction: dto.nextAction,
          remarks: dto.remarks,
        },
        include: {
          ticket: { select: { id: true, ticketNumber: true, subject: true } },
          engineer: { select: { id: true, firstName: true, lastName: true } },
        },
      });
    }

    return this.prisma.siteVisit.create({
      data: {
        ticketId: dto.ticketId,
        engineerId,
        checkInTime: dto.checkInTime ? new Date(dto.checkInTime) : new Date(),
        checkInLat: dto.checkInLat,
        checkInLng: dto.checkInLng,
        workPerformed: dto.workPerformed,
        partsUsed: dto.partsUsed,
        nextAction: dto.nextAction,
        remarks: dto.remarks,
      },
      include: {
        ticket: { select: { id: true, ticketNumber: true, subject: true } },
        engineer: { select: { id: true, firstName: true, lastName: true } },
      },
    });
  }

  async findAll(pagination: PaginationDto, filters?: any) {
    const page = pagination.page ?? 1;
    const limit = pagination.limit ?? 20;
    const sortBy = pagination.sortBy ?? 'createdAt';
    const sortOrder = (pagination.sortOrder ?? 'desc').toLowerCase() as 'asc' | 'desc';
    const skip = (page - 1) * limit;

    const where: any = {};
    if (filters?.ticketId) where.ticketId = filters.ticketId;
    if (filters?.engineerId) where.engineerId = filters.engineerId;
    if (filters?.isWithinGeofence !== undefined) where.isWithinGeofence = filters.isWithinGeofence === 'true';
    if (filters?.fromDate || filters?.toDate) {
      where.checkInTime = {};
      if (filters.fromDate) where.checkInTime.gte = new Date(filters.fromDate);
      if (filters.toDate) where.checkInTime.lte = new Date(filters.toDate);
    }

    const [data, total] = await Promise.all([
      this.prisma.siteVisit.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
        include: {
          ticket: { select: { id: true, ticketNumber: true, subject: true } },
          engineer: { select: { id: true, firstName: true, lastName: true } },
          _count: { select: { proofEvidences: true } },
        },
      }),
      this.prisma.siteVisit.count({ where }),
    ]);

    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findOne(id: string) {
    const visit = await this.prisma.siteVisit.findUnique({
      where: { id },
      include: {
        ticket: { select: { id: true, ticketNumber: true, subject: true, siteLocation: true } },
        engineer: { select: { id: true, firstName: true, lastName: true, email: true } },
        proofEvidences: true,
      },
    });
    if (!visit) throw new NotFoundException(`Site visit ${id} not found`);
    return visit;
  }

  async update(id: string, dto: UpdateSiteVisitDto) {
    const visit = await this.prisma.siteVisit.findUnique({ where: { id } });
    if (!visit) throw new NotFoundException(`Site visit ${id} not found`);

    return this.prisma.siteVisit.update({
      where: { id },
      data: {
        checkOutTime: dto.checkOutTime ? new Date(dto.checkOutTime) : undefined,
        checkOutLat: dto.checkOutLat,
        checkOutLng: dto.checkOutLng,
        workPerformed: dto.workPerformed,
        partsUsed: dto.partsUsed,
        nextAction: dto.nextAction,
        remarks: dto.remarks,
      },
      include: {
        ticket: true,
        engineer: true,
      },
    });
  }

  async checkIn(id: string, dto: CheckInDto, userId: string) {
    const visit = await this.prisma.siteVisit.findUnique({
      where: { id },
      include: { ticket: { include: { siteLocation: true } } },
    });
    if (!visit) throw new NotFoundException(`Site visit ${id} not found`);
    if (visit.checkInTime) throw new BadRequestException('Already checked in');

    let isWithinGeofence: boolean | null = null;
    let geoOverrideReason: string | null = null;

    if (visit.ticket.siteLocation) {
      const site = visit.ticket.siteLocation;
      const geoResult = this.geoFenceService.isWithinGeofence(
        dto.latitude,
        dto.longitude,
        site.latitude,
        site.longitude,
        site.geoFenceRadius,
      );
      isWithinGeofence = geoResult.isValid;

      if (!geoResult.isValid) {
        if (!dto.overrideReason) {
          throw new BadRequestException(
            `Location is ${Math.round(geoResult.distance)}m away (radius: ${site.geoFenceRadius}m). Provide overrideReason.`,
          );
        }
        geoOverrideReason = dto.overrideReason;
      }
    }

    return this.prisma.siteVisit.update({
      where: { id },
      data: {
        checkInTime: new Date(),
        checkInLat: dto.latitude,
        checkInLng: dto.longitude,
        isWithinGeofence,
        geoOverrideReason,
      },
      include: {
        ticket: true,
        engineer: true,
      },
    });
  }

  async checkOut(id: string, dto: CheckOutDto) {
    const visit = await this.prisma.siteVisit.findUnique({ where: { id } });
    if (!visit) throw new NotFoundException(`Site visit ${id} not found`);
    if (!visit.checkInTime) throw new BadRequestException('Must check in first');
    if (visit.checkOutTime) throw new BadRequestException('Already checked out');

    return this.prisma.siteVisit.update({
      where: { id },
      data: {
        checkOutTime: new Date(),
        checkOutLat: dto.latitude,
        checkOutLng: dto.longitude,
        workPerformed: dto.workPerformed,
        partsUsed: dto.partsUsed,
        nextAction: dto.nextAction,
        remarks: dto.remarks,
      },
      include: {
        ticket: true,
        engineer: true,
      },
    });
  }
}
