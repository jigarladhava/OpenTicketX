import { Injectable, NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../config/prisma.service';
import { CreateContractDto } from './dto/create-contract.dto';
import { UpdateContractDto } from './dto/update-contract.dto';
import { PaginationDto } from '../common/dto/pagination.dto';
import { ContractStatus } from '@prisma/client';

@Injectable()
export class ContractsService {
  constructor(private prisma: PrismaService) {}

  private resolvePrimaryVendorId(vendorShares?: { vendorId?: string; isPrimary?: boolean }[]) {
    if (!vendorShares || vendorShares.length === 0) return undefined;
    const primary = vendorShares.find((s) => s.isPrimary);
    return primary?.vendorId ?? vendorShares[0].vendorId;
  }

  private validateVendorShares(vendorShares?: { vendorId?: string; sharePercent?: number }[]) {
    if (!vendorShares) return;
    if (vendorShares.length === 0) return;
    const total = vendorShares.reduce((sum, s) => sum + (s.sharePercent ?? 0), 0);
    if (Math.abs(total - 100) > 0.01) {
      throw new BadRequestException(`Vendor share percentages must total 100 (got ${total})`);
    }
    const vendorIds = vendorShares.map((s) => s.vendorId);
    if (new Set(vendorIds).size !== vendorIds.length) {
      throw new BadRequestException('Duplicate vendor in share list');
    }
  }

  async create(dto: CreateContractDto) {
    const existing = await this.prisma.contract.findUnique({
      where: { contractNumber: dto.contractNumber },
    });
    if (existing) {
      throw new ConflictException(`Contract number ${dto.contractNumber} already exists`);
    }

    this.validateVendorShares(dto.vendorShares);

    const { siteIds, instrumentIds, vendorShares, ...contractData } = dto;

    const vendorId = dto.vendorId ?? this.resolvePrimaryVendorId(vendorShares);
    if (!vendorId) {
      throw new BadRequestException('Either vendorId or vendorShares is required');
    }

    return this.prisma.contract.create({
      data: {
        ...contractData,
        vendorId,
        startDate: new Date(dto.startDate),
        endDate: new Date(dto.endDate),
        contractValue: dto.contractValue ? dto.contractValue : null,
        sites: siteIds
          ? { create: siteIds.map((siteId) => ({ siteId })) }
          : undefined,
        instruments: instrumentIds
          ? { create: instrumentIds.map((instrumentId) => ({ instrumentId })) }
          : undefined,
        vendorShares: vendorShares
          ? { create: vendorShares.map((s) => ({ vendorId: s.vendorId, sharePercent: s.sharePercent, isPrimary: s.isPrimary ?? false })) }
          : undefined,
      },
      include: {
        vendor: true,
        tenderType: true,
        sites: { include: { contract: { select: { id: true } } } },
        instruments: { include: { instrument: true } },
        vendorShares: { include: { vendor: { select: { id: true, vendorName: true, vendorCode: true } } } },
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
    if (filters?.status) where.status = filters.status;
    if (filters?.vendorId) where.vendorId = filters.vendorId;
    if (filters?.search) {
      where.OR = [
        { contractName: { contains: filters.search, mode: 'insensitive' } },
        { contractNumber: { contains: filters.search, mode: 'insensitive' } },
      ];
    }

    const [data, total] = await Promise.all([
      this.prisma.contract.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
        include: {
          vendor: { select: { id: true, vendorName: true, vendorCode: true } },
          tenderType: { select: { id: true, tenderName: true } },
          vendorShares: { include: { vendor: { select: { id: true, vendorName: true, vendorCode: true } } } },
          _count: { select: { tickets: true, penaltyCalculations: true } },
        },
      }),
      this.prisma.contract.count({ where }),
    ]);

    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findOne(id: string) {
    const contract = await this.prisma.contract.findUnique({
      where: { id },
      include: {
        vendor: { include: { contractorUsers: { include: { user: { include: { roles: true } } } } } },
        tenderType: true,
        slaProfile: { include: { dimensions: true } },
        workingHoursProfile: { include: { schedules: true } },
        sites: { include: { contract: { select: { id: true } } } },
        instruments: { include: { instrument: true } },
        penaltyRules: { include: { slabs: true } },
        contractUsers: { include: { user: { include: { roles: true } } } },
        vendorShares: { include: { vendor: { select: { id: true, vendorName: true, vendorCode: true } } } },
      },
    });
    if (!contract) {
      throw new NotFoundException(`Contract with ID ${id} not found`);
    }
    return contract;
  }

  async update(id: string, dto: UpdateContractDto) {
    const contract = await this.prisma.contract.findUnique({
      where: { id },
      include: { vendorShares: true },
    });
    if (!contract) {
      throw new NotFoundException(`Contract with ID ${id} not found`);
    }

    this.validateVendorShares(dto.vendorShares);

    const { siteIds, instrumentIds, vendorShares, ...updateData } = dto;

    if (siteIds) {
      await this.prisma.contractSite.deleteMany({ where: { contractId: id } });
      await this.prisma.contractSite.createMany({
        data: siteIds.map((siteId) => ({ contractId: id, siteId })),
      });
    }

    if (instrumentIds) {
      await this.prisma.contractInstrument.deleteMany({ where: { contractId: id } });
      await this.prisma.contractInstrument.createMany({
        data: instrumentIds.map((instrumentId) => ({ contractId: id, instrumentId })),
      });
    }

    if (vendorShares) {
      await this.prisma.contractVendorShare.deleteMany({ where: { contractId: id } });
      await this.prisma.contractVendorShare.createMany({
        data: vendorShares.map((s) => ({
          contractId: id,
          vendorId: s.vendorId,
          sharePercent: s.sharePercent,
          isPrimary: s.isPrimary ?? false,
        })),
      });
    }

    const vendorId = dto.vendorId ?? (vendorShares ? this.resolvePrimaryVendorId(vendorShares) : undefined);

    return this.prisma.contract.update({
      where: { id },
      data: {
        ...updateData,
        vendorId,
        startDate: updateData.startDate ? new Date(updateData.startDate) : undefined,
        endDate: updateData.endDate ? new Date(updateData.endDate) : undefined,
        contractValue: updateData.contractValue ? updateData.contractValue : undefined,
      },
      include: {
        vendor: true,
        tenderType: true,
        sites: true,
        instruments: { include: { instrument: true } },
        vendorShares: { include: { vendor: { select: { id: true, vendorName: true, vendorCode: true } } } },
      },
    });
  }

  async updateStatus(id: string, status: ContractStatus) {
    const contract = await this.prisma.contract.findUnique({ where: { id } });
    if (!contract) {
      throw new NotFoundException(`Contract with ID ${id} not found`);
    }
    return this.prisma.contract.update({ where: { id }, data: { status } });
  }

  async addPenaltyRule(contractId: string, dto: any) {
    const contract = await this.prisma.contract.findUnique({ where: { id: contractId } });
    if (!contract) {
      throw new NotFoundException(`Contract with ID ${contractId} not found`);
    }

    const { slabs, ...ruleData } = dto;
    const createData: any = { contractId, ...ruleData };

    if (slabs && Array.isArray(slabs) && slabs.length > 0) {
      createData.slabs = {
        create: slabs.map((s: any) => ({
          fromHours: typeof s.fromHours === 'number' ? s.fromHours : 0,
          toHours: s.toHours != null ? (typeof s.toHours === 'number' ? s.toHours : null) : null,
          rate: typeof s.rate === 'number' ? s.rate : 0,
          unit: s.unit === 'DAYS' ? 'DAYS' : 'HOURS',
        })),
      };
    }

    return this.prisma.contractPenaltyRule.create({
      data: createData,
      include: { slabs: true },
    });
  }

  async updatePenaltyRule(contractId: string, ruleId: string, dto: any) {
    const rule = await this.prisma.contractPenaltyRule.findUnique({ where: { id: ruleId } });
    if (!rule) {
      throw new NotFoundException(`Penalty rule with ID ${ruleId} not found`);
    }
    if (rule.contractId !== contractId) {
      throw new NotFoundException(`Penalty rule does not belong to contract`);
    }

    const { slabs, ...ruleData } = dto;

    if (slabs) {
      await this.prisma.penaltySlab.deleteMany({ where: { penaltyRuleId: ruleId } });
    }

    return this.prisma.contractPenaltyRule.update({
      where: { id: ruleId },
      data: {
        ...ruleData,
        slabs: slabs ? { create: slabs } : undefined,
      },
      include: { slabs: true },
    });
  }

  async deletePenaltyRule(contractId: string, ruleId: string) {
    const rule = await this.prisma.contractPenaltyRule.findUnique({ where: { id: ruleId } });
    if (!rule) {
      throw new NotFoundException(`Penalty rule with ID ${ruleId} not found`);
    }
    if (rule.contractId !== contractId) {
      throw new NotFoundException(`Penalty rule does not belong to contract`);
    }

    await this.prisma.contractPenaltyRule.delete({ where: { id: ruleId } });
    return { message: 'Penalty rule deleted' };
  }

  async getPenalties(id: string) {
    const contract = await this.prisma.contract.findUnique({ where: { id } });
    if (!contract) {
      throw new NotFoundException(`Contract with ID ${id} not found`);
    }

    return this.prisma.penaltyCalculation.findMany({
      where: { contractId: id },
      include: {
        items: true,
        ticket: { select: { ticketNumber: true, subject: true } },
      },
      orderBy: { calculationDate: 'desc' },
    });
  }

  async getContractUsers(contractId: string) {
    const contract = await this.prisma.contract.findUnique({ where: { id: contractId } });
    if (!contract) {
      throw new NotFoundException(`Contract with ID ${contractId} not found`);
    }

    const users = await this.prisma.contractUser.findMany({
      where: { contractId },
      include: {
        user: { include: { roles: true } },
      },
    });

    return users.map((cu) => ({
      id: cu.user.id,
      email: cu.user.email,
      firstName: cu.user.firstName,
      lastName: cu.user.lastName,
      phone: cu.user.phone,
      isActive: cu.user.isActive,
      userType: cu.user.userType,
      roles: cu.user.roles,
    }));
  }

  async assignUserToContract(contractId: string, dto: any) {
    const contract = await this.prisma.contract.findUnique({ where: { id: contractId } });
    if (!contract) {
      throw new NotFoundException(`Contract with ID ${contractId} not found`);
    }

    const user = await this.prisma.user.findUnique({ where: { id: dto.userId } });
    if (!user) {
      throw new NotFoundException(`User with ID ${dto.userId} not found`);
    }

    const existing = await this.prisma.contractUser.findUnique({
      where: { contractId_userId: { contractId, userId: dto.userId } },
    });

    if (existing) {
      throw new ConflictException('User is already assigned to this contract');
    }

    return this.prisma.contractUser.create({
      data: { contractId, userId: dto.userId },
    });
  }

  async removeUserFromContract(contractId: string, userId: string) {
    const assignment = await this.prisma.contractUser.findUnique({
      where: { contractId_userId: { contractId, userId } },
    });

    if (!assignment) {
      throw new NotFoundException('User is not assigned to this contract');
    }

    await this.prisma.contractUser.delete({ where: { id: assignment.id } });
    return { message: 'User removed from contract successfully' };
  }

  async getVendorShares(contractId: string) {
    const contract = await this.prisma.contract.findUnique({ where: { id: contractId } });
    if (!contract) throw new NotFoundException(`Contract with ID ${contractId} not found`);

    return this.prisma.contractVendorShare.findMany({
      where: { contractId },
      include: { vendor: { select: { id: true, vendorName: true, vendorCode: true } } },
      orderBy: { createdAt: 'asc' },
    });
  }

  async addVendorShare(contractId: string, dto: { vendorId: string; sharePercent: number; isPrimary?: boolean }) {
    const contract = await this.prisma.contract.findUnique({
      where: { id: contractId },
      include: { vendorShares: true },
    });
    if (!contract) throw new NotFoundException(`Contract with ID ${contractId} not found`);

    const existing = contract.vendorShares.find((s) => s.vendorId === dto.vendorId);
    if (existing) throw new ConflictException('Vendor is already part of this contract');

    const newTotal = contract.vendorShares.reduce((sum, s) => sum + s.sharePercent, 0) + dto.sharePercent;
    if (newTotal > 100) {
      throw new BadRequestException(`Total vendor share would exceed 100% (new total ${newTotal})`);
    }

    if (dto.isPrimary) {
      await this.prisma.contractVendorShare.updateMany({
        where: { contractId },
        data: { isPrimary: false },
      });
    }

    return this.prisma.contractVendorShare.create({
      data: {
        contractId,
        vendorId: dto.vendorId,
        sharePercent: dto.sharePercent,
        isPrimary: dto.isPrimary ?? false,
      },
      include: { vendor: { select: { id: true, vendorName: true, vendorCode: true } } },
    });
  }

  async updateVendorShare(contractId: string, shareId: string, dto: { sharePercent?: number; isPrimary?: boolean }) {
    const share = await this.prisma.contractVendorShare.findUnique({ where: { id: shareId } });
    if (!share || share.contractId !== contractId) {
      throw new NotFoundException('Vendor share not found');
    }

    if (dto.isPrimary) {
      await this.prisma.contractVendorShare.updateMany({
        where: { contractId },
        data: { isPrimary: false },
      });
    }

    return this.prisma.contractVendorShare.update({
      where: { id: shareId },
      data: { sharePercent: dto.sharePercent, isPrimary: dto.isPrimary },
      include: { vendor: { select: { id: true, vendorName: true, vendorCode: true } } },
    });
  }

  async removeVendorShare(contractId: string, shareId: string) {
    const share = await this.prisma.contractVendorShare.findUnique({ where: { id: shareId } });
    if (!share || share.contractId !== contractId) {
      throw new NotFoundException('Vendor share not found');
    }

    await this.prisma.contractVendorShare.delete({ where: { id: shareId } });
    return { message: 'Vendor share removed' };
  }
}
