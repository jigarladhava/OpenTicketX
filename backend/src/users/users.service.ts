import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../config/prisma.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { SwitchContractorDto } from './dto/switch-contractor.dto';
import { PaginationDto } from '../common/dto/pagination.dto';
import { TicketStatus } from '@prisma/client';
import * as bcrypt from 'bcrypt';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async findAll(pagination: PaginationDto) {
    const page = pagination.page ?? 1;
    const limit = pagination.limit ?? 20;
    const sortBy = pagination.sortBy ?? 'createdAt';
    const sortOrder = (pagination.sortOrder ?? 'desc').toLowerCase() as 'asc' | 'desc';
    const skip = (page - 1) * limit;

    const [users, total] = await Promise.all([
      this.prisma.user.findMany({
        skip,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
        include: { roles: true, contractorUsers: { include: { vendor: true } } },
      }),
      this.prisma.user.count(),
    ]);

    return {
      data: users.map((u) => ({
        id: u.id,
        email: u.email,
        firstName: u.firstName,
        lastName: u.lastName,
        phone: u.phone,
        avatarUrl: u.avatarUrl,
        isActive: u.isActive,
        userType: u.userType,
        roles: u.roles,
        contractorUsers: u.contractorUsers?.map(cu => ({
          id: cu.id,
          userId: cu.userId,
          vendorId: cu.vendorId,
          isManager: cu.isManager,
          vendor: cu.vendor,
        })),
        createdAt: u.createdAt,
        updatedAt: u.updatedAt,
      })),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async create(dto: CreateUserDto) {
    const existing = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (existing) {
      throw new ConflictException('Email already in use');
    }

    const saltRounds = 12;
    const passwordHash = await bcrypt.hash(dto.password, saltRounds);

    const user = await this.prisma.user.create({
      data: {
        email: dto.email,
        passwordHash,
        firstName: dto.firstName,
        lastName: dto.lastName,
        phone: dto.phone,
        isActive: dto.isActive ?? true,
        userType: dto.userType ?? 'ORGANIZATION',
        roles: { create: dto.roles.map((role) => ({ role })) },
        contractorUsers: dto.vendorId ? { create: { vendorId: dto.vendorId } } : undefined,
      },
      include: { roles: true, contractorUsers: { include: { vendor: true } } },
    });

    return {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      phone: user.phone,
      avatarUrl: user.avatarUrl,
      isActive: user.isActive,
      userType: user.userType,
      roles: user.roles,
      contractorUsers: user.contractorUsers?.map(cu => ({
        id: cu.id,
        userId: cu.userId,
        vendorId: cu.vendorId,
        isManager: cu.isManager,
        vendor: cu.vendor,
      })),
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }

  async findOne(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: { roles: true, contractorUsers: { include: { vendor: true } } },
    });

    if (!user) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }

    return {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      phone: user.phone,
      avatarUrl: user.avatarUrl,
      isActive: user.isActive,
      userType: user.userType,
      roles: user.roles,
      contractorUsers: user.contractorUsers?.map(cu => ({
        id: cu.id,
        userId: cu.userId,
        vendorId: cu.vendorId,
        isManager: cu.isManager,
        vendor: cu.vendor,
      })),
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }

  async update(id: string, dto: UpdateUserDto) {
    const user = await this.prisma.user.findUnique({ 
      where: { id },
      include: { contractorUsers: { include: { vendor: true } } }
    });
    if (!user) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }

    if (dto.email && dto.email !== user.email) {
      const existing = await this.prisma.user.findUnique({ where: { email: dto.email } });
      if (existing) {
        throw new ConflictException('Email already in use');
      }
    }

    const updateData: any = {
      firstName: dto.firstName,
      lastName: dto.lastName,
      email: dto.email,
      phone: dto.phone,
      avatarUrl: dto.avatarUrl,
      isActive: dto.isActive,
      userType: dto.userType,
    };

    if (dto.roles) {
      updateData.roles = { create: dto.roles.map((role) => ({ role })) };
      await this.prisma.userRole.deleteMany({ where: { userId: id } });
    }

    await this.prisma.user.update({
      where: { id },
      data: updateData,
      include: { contractorUsers: { include: { vendor: true } } },
    });

    return this.findOne(id);
  }

  async changePassword(id: string, dto: ChangePasswordDto) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }

    const isPasswordValid = await bcrypt.compare(dto.currentPassword, user.passwordHash);
    if (!isPasswordValid) {
      throw new ConflictException('Current password is incorrect');
    }

    const saltRounds = 12;
    const passwordHash = await bcrypt.hash(dto.newPassword, saltRounds);

    await this.prisma.user.update({
      where: { id },
      data: { passwordHash },
    });

    return { message: 'Password changed successfully' };
  }

  async remove(id: string) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }

    await this.prisma.user.delete({ where: { id } });
    return { message: 'User deleted successfully' };
  }

  async switchContractor(userId: string, dto: SwitchContractorDto) {
    const user = await this.prisma.user.findUnique({ 
      where: { id: userId },
      include: { contractorUsers: true }
    });
    if (!user) {
      throw new NotFoundException(`User with ID ${userId} not found`);
    }

    const vendor = await this.prisma.vendor.findUnique({ where: { id: dto.newVendorId } });
    if (!vendor) {
      throw new NotFoundException(`Vendor with ID ${dto.newVendorId} not found`);
    }

    const performedBy = await this.prisma.user.findUnique({ where: { id: userId }, select: { firstName: true, lastName: true } });

    const pendingTickets = await this.prisma.ticket.findMany({
      where: {
        assignedFieldEngineerId: userId,
        status: { in: ['ASSIGNED', 'SITE_VISIT_STARTED', 'UNDER_RECTIFICATION', 'WAITING'] }
      }
    });

    const assignmentHistoryRecords: any[] = [];

    if (pendingTickets.length > 0 && dto.reassignTicketsToUserId) {
      const reassignToUser = await this.prisma.user.findUnique({ where: { id: dto.reassignTicketsToUserId } });
      if (!reassignToUser) {
        throw new NotFoundException(`Reassign user with ID ${dto.reassignTicketsToUserId} not found`);
      }

      const reassignToUserInfo = await this.prisma.user.findUnique({ 
        where: { id: dto.reassignTicketsToUserId }, 
        select: { firstName: true, lastName: true } 
      });

      for (const ticket of pendingTickets) {
        assignmentHistoryRecords.push({
          ticketId: ticket.id,
          unassignedFromId: userId,
          unassignedFromName: performedBy ? `${performedBy.firstName} ${performedBy.lastName}` : userId,
          assignedToId: dto.reassignTicketsToUserId,
          assignedToName: reassignToUserInfo ? `${reassignToUserInfo.firstName} ${reassignToUserInfo.lastName}` : dto.reassignTicketsToUserId,
          changedById: userId,
          changedByName: performedBy ? `${performedBy.firstName} ${performedBy.lastName}` : userId,
          reason: `Contractor switched from ${user.contractorUsers[0]?.vendorId || 'none'} to ${dto.newVendorId}`,
          ticketStatus: ticket.status,
        });
      }

      await this.prisma.$transaction([
        this.prisma.ticket.updateMany({
          where: {
            assignedFieldEngineerId: userId,
            status: { in: ['ASSIGNED', 'SITE_VISIT_STARTED', 'UNDER_RECTIFICATION', 'WAITING'] }
          },
          data: { assignedFieldEngineerId: dto.reassignTicketsToUserId }
        }),
        ...(assignmentHistoryRecords.length > 0 
          ? [this.prisma.ticketAssignmentHistory.createMany({ data: assignmentHistoryRecords })]
          : []),
      ]);
    } else if (pendingTickets.length > 0 && !dto.reassignTicketsToUserId) {
      throw new ConflictException(`User has ${pendingTickets.length} pending tickets. Provide reassignTicketsToUserId to reassign them.`);
    }

    if (user.contractorUsers.length > 0) {
      await this.prisma.userContractor.update({
        where: { id: user.contractorUsers[0].id },
        data: { vendorId: dto.newVendorId }
      });
    } else {
      await this.prisma.userContractor.create({
        data: { userId, vendorId: dto.newVendorId }
      });
    }

    return this.findOne(userId);
  }

  async getPendingTickets(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException(`User with ID ${userId} not found`);
    }

    return this.prisma.ticket.findMany({
      where: {
        assignedFieldEngineerId: userId,
        status: { in: ['ASSIGNED', 'SITE_VISIT_STARTED', 'UNDER_RECTIFICATION', 'WAITING'] }
      },
      select: {
        id: true,
        ticketNumber: true,
        subject: true,
        status: true,
        priority: true,
        slaStatus: true,
        contract: { select: { contractNumber: true, contractName: true } },
        siteLocation: { select: { siteName: true } },
      },
      orderBy: { createdAt: 'desc' }
    });
  }
}
