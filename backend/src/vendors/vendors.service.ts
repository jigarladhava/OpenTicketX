import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../config/prisma.service';
import { CreateVendorDto } from './dto/create-vendor.dto';
import { UpdateVendorDto } from './dto/update-vendor.dto';
import { AssignUserToContractorDto } from './dto/assign-user-to-contractor.dto';
import { PaginationDto } from '../common/dto/pagination.dto';
import { VendorStatus } from '@prisma/client';

@Injectable()
export class VendorsService {
  constructor(private prisma: PrismaService) {}

  async create(dto: CreateVendorDto) {
    const existing = await this.prisma.vendor.findUnique({
      where: { vendorCode: dto.vendorCode },
    });
    if (existing) {
      throw new ConflictException(`Vendor code ${dto.vendorCode} already exists`);
    }

    return this.prisma.vendor.create({ data: dto });
  }

  async findAll(pagination: PaginationDto, filters?: any) {
    const page = pagination.page ?? 1;
    const limit = pagination.limit ?? 20;
    const sortBy = pagination.sortBy ?? 'createdAt';
    const sortOrder = (pagination.sortOrder ?? 'desc').toLowerCase() as 'asc' | 'desc';
    const skip = (page - 1) * limit;

    const where: any = {};
    if (filters?.status) where.status = filters.status;
    if (filters?.vendorType) where.vendorType = filters.vendorType;
    if (filters?.search) {
      where.OR = [
        { vendorName: { contains: filters.search, mode: 'insensitive' } },
        { vendorCode: { contains: filters.search, mode: 'insensitive' } },
      ];
    }

    const [data, total] = await Promise.all([
      this.prisma.vendor.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
        include: {
          _count: { select: { contracts: true } },
        },
      }),
      this.prisma.vendor.count({ where }),
    ]);

    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findOne(id: string) {
    const vendor = await this.prisma.vendor.findUnique({
      where: { id },
      include: { 
        contracts: true,
        contractorUsers: { 
          include: { 
            user: { include: { roles: true } }
          }
        }
      },
    });
    if (!vendor) {
      throw new NotFoundException(`Vendor with ID ${id} not found`);
    }
    return vendor;
  }

  async update(id: string, dto: UpdateVendorDto) {
    const vendor = await this.prisma.vendor.findUnique({ where: { id } });
    if (!vendor) {
      throw new NotFoundException(`Vendor with ID ${id} not found`);
    }
    return this.prisma.vendor.update({ where: { id }, data: dto });
  }

  async updateStatus(id: string, status: VendorStatus) {
    const vendor = await this.prisma.vendor.findUnique({ where: { id } });
    if (!vendor) {
      throw new NotFoundException(`Vendor with ID ${id} not found`);
    }
    return this.prisma.vendor.update({ where: { id }, data: { status } });
  }

  async getContractorUsers(vendorId: string) {
    const vendor = await this.prisma.vendor.findUnique({ where: { id: vendorId } });
    if (!vendor) {
      throw new NotFoundException(`Vendor with ID ${vendorId} not found`);
    }

    const users = await this.prisma.userContractor.findMany({
      where: { vendorId },
      include: {
        user: {
          include: { roles: true },
        },
      },
    });

    return users.map((uc) => ({
      id: uc.user.id,
      email: uc.user.email,
      firstName: uc.user.firstName,
      lastName: uc.user.lastName,
      phone: uc.user.phone,
      isActive: uc.user.isActive,
      userType: uc.user.userType,
      roles: uc.user.roles,
      isManager: uc.isManager,
    }));
  }

  async assignUserToContractor(vendorId: string, dto: AssignUserToContractorDto) {
    const vendor = await this.prisma.vendor.findUnique({ where: { id: vendorId } });
    if (!vendor) {
      throw new NotFoundException(`Vendor with ID ${vendorId} not found`);
    }

    const user = await this.prisma.user.findUnique({ where: { id: dto.userId } });
    if (!user) {
      throw new NotFoundException(`User with ID ${dto.userId} not found`);
    }

    const existing = await this.prisma.userContractor.findUnique({
      where: {
        userId_vendorId: { userId: dto.userId, vendorId },
      },
    });

    if (existing) {
      // Update existing assignment
      return this.prisma.userContractor.update({
        where: { id: existing.id },
        data: { isManager: dto.isManager ?? false },
      });
    }

    // Create new assignment
    return this.prisma.userContractor.create({
      data: {
        userId: dto.userId,
        vendorId,
        isManager: dto.isManager ?? false,
      },
    });
  }

  async removeUserFromContractor(vendorId: string, userId: string) {
    const assignment = await this.prisma.userContractor.findUnique({
      where: {
        userId_vendorId: { userId, vendorId },
      },
    });

    if (!assignment) {
      throw new NotFoundException('User is not assigned to this contractor');
    }

    await this.prisma.userContractor.delete({ where: { id: assignment.id } });
    return { message: 'User removed from contractor successfully' };
  }
}
