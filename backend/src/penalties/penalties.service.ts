import { Injectable, NotFoundException, Optional, Inject } from '@nestjs/common';
import { PrismaService } from '../config/prisma.service';
import { WorkingHoursService } from '../working-hours/working-hours.service';
import { ReviewPenaltyDto, WaivePenaltyDto } from './dto/penalty.dto';
import { PaginationDto } from '../common/dto/pagination.dto';
import { PenaltyCategory, PenaltyStatus } from '@prisma/client';

@Injectable()
export class PenaltiesService {
  constructor(
    private prisma: PrismaService,
    @Optional() @Inject(WorkingHoursService) private workingHoursService?: WorkingHoursService,
  ) {}

  async findAll(pagination: PaginationDto, filters?: any) {
    const page = pagination.page ?? 1;
    const limit = pagination.limit ?? 20;
    const sortBy = pagination.sortBy ?? 'calculationDate';
    const sortOrder = (pagination.sortOrder ?? 'desc').toLowerCase() as 'asc' | 'desc';
    const skip = (page - 1) * limit;

    const where: any = {};
    if (filters?.contractId) where.contractId = filters.contractId;
    if (filters?.vendorId) where.vendorId = filters.vendorId;
    if (filters?.status) where.status = filters.status;
    if (filters?.billingCycle) where.billingCycle = filters.billingCycle;

    const [data, total] = await Promise.all([
      this.prisma.penaltyCalculation.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [sortBy]: sortOrder },
        include: {
          ticket: { select: { id: true, ticketNumber: true, subject: true } },
          contract: { select: { id: true, contractNumber: true, contractName: true } },
          reviewedBy: { select: { id: true, firstName: true, lastName: true } },
          _count: { select: { items: true } },
        },
      }),
      this.prisma.penaltyCalculation.count({ where }),
    ]);

    return {
      data,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async findOne(id: string) {
    const penalty = await this.prisma.penaltyCalculation.findUnique({
      where: { id },
      include: {
        ticket: true,
        contract: { include: { vendor: true } },
        reviewedBy: true,
        items: true,
        ticketPenalties: true,
      },
    });
    if (!penalty) throw new NotFoundException(`Penalty ${id} not found`);
    return penalty;
  }

  async review(id: string, dto: ReviewPenaltyDto, userId: string) {
    const penalty = await this.prisma.penaltyCalculation.findUnique({ where: { id } });
    if (!penalty) throw new NotFoundException(`Penalty ${id} not found`);
    if (penalty.status !== PenaltyStatus.DRAFT && penalty.status !== PenaltyStatus.PENDING_REVIEW) {
      throw new NotFoundException(`Penalty in status ${penalty.status} cannot be reviewed`);
    }

    return this.prisma.penaltyCalculation.update({
      where: { id },
      data: {
        status: dto.status,
        reviewedById: userId,
        reviewDate: new Date(),
        remarks: dto.remarks,
      },
      include: { items: true, ticket: true, contract: true },
    });
  }

  async waive(id: string, dto: WaivePenaltyDto, userId: string) {
    const penalty = await this.prisma.penaltyCalculation.findUnique({ where: { id } });
    if (!penalty) throw new NotFoundException(`Penalty ${id} not found`);
    if (penalty.status !== PenaltyStatus.APPROVED) {
      throw new NotFoundException('Only approved penalties can be waived');
    }

    const waiverAmount = penalty.cappedPenaltyAmount;
    const finalPenaltyAmount = Math.max(0, Number(penalty.cappedPenaltyAmount) - Number(waiverAmount));

    return this.prisma.penaltyCalculation.update({
      where: { id },
      data: {
        status: PenaltyStatus.WAIVED,
        waiverAmount,
        finalPenaltyAmount,
        waiverReason: dto.waiverReason,
        reviewedById: userId,
        reviewDate: new Date(),
        remarks: dto.remarks,
      },
      include: { items: true },
    });
  }

  async calculateForTicket(ticketId: string) {
    const ticket = await this.prisma.ticket.findUnique({
      where: { id: ticketId },
      include: {
        contract: {
          include: {
            penaltyRules: { include: { slabs: true }, where: { isActive: true } },
            vendor: true,
            vendorShares: { include: { vendor: true } },
            instruments: { include: { instrument: true } },
            workingHoursProfile: true,
          },
        },
        slaTimers: true,
        instruments: { include: { instrument: true } },
      },
    });
    if (!ticket) throw new NotFoundException(`Ticket ${ticketId} not found`);
    if (!ticket.resolutionTime) {
      throw new NotFoundException('Ticket must be resolved before penalty calculation');
    }

    const penaltyItems = await this.buildPenaltyItems(ticket);
    const totalPenaltyAmount = penaltyItems.reduce((sum, item) => sum + item.amount, 0);
    const contractInstruments = ticket.contract.instruments;
    const totalEquipmentCost = contractInstruments.reduce(
      (sum, ci) => sum + (Number(ci.instrument.equipmentCost) ?? 0),
      0,
    );
    const penaltyCapAmount = totalEquipmentCost * (ticket.contract.maxPenaltyCapPercent / 100);
    const cappedPenaltyAmount = Math.min(totalPenaltyAmount, penaltyCapAmount);

    const now = new Date();
    const billingCycle = `${now.toLocaleString('en-US', { month: 'short' })} ${now.getFullYear()}`;

    const shares = ticket.contract.vendorShares?.length > 0 ? ticket.contract.vendorShares : undefined;

    const createCalculation = async (vendorId: string, sharePercent: number) => {
      const shareRatio = sharePercent / 100;
      const shareTotal = totalPenaltyAmount * shareRatio;
      const shareCapped = Math.min(shareTotal, cappedPenaltyAmount * shareRatio);

      const penaltyCalculation = await this.prisma.penaltyCalculation.create({
        data: {
          penaltyNumber: `PEN-${now.getFullYear()}${(now.getMonth() + 1).toString().padStart(2, '0')}-${Date.now().toString().slice(-6)}`,
          ticketId,
          contractId: ticket.contractId,
          vendorId,
          billingCycle,
          status: PenaltyStatus.DRAFT,
          totalPenaltyAmount: shareTotal,
          penaltyCapAmount: penaltyCapAmount * shareRatio,
          cappedPenaltyAmount: shareCapped,
          finalPenaltyAmount: shareCapped,
          items: {
            create: penaltyItems.map((item) => ({
              penaltyCategory: item.penaltyCategory,
              description: `${item.description} (vendor share ${sharePercent}%)`,
              calculationDetails: { ...item.calculationDetails, vendorSharePercent: sharePercent },
              quantity: item.quantity * shareRatio,
              rate: item.rate,
              amount: item.amount * shareRatio,
            })),
          },
        },
        include: { items: true },
      });

      await this.prisma.ticketPenalty.create({
        data: { ticketId, penaltyCalculationId: penaltyCalculation.id },
      });

      return penaltyCalculation;
    };

    if (shares) {
      const results = [];
      for (const share of shares) {
        results.push(await createCalculation(share.vendorId, share.sharePercent));
      }
      return { calculations: results, totalPenaltyAmount, cappedPenaltyAmount };
    }

    const calculation = await createCalculation(
      ticket.vendorId ?? ticket.contract.vendorId,
      100,
    );
    return { calculations: [calculation], totalPenaltyAmount, cappedPenaltyAmount };
  }

  private async buildPenaltyItems(ticket: any) {
    const items: {
      penaltyCategory: PenaltyCategory;
      description: string;
      calculationDetails: any;
      quantity: number;
      rate: number;
      amount: number;
    }[] = [];

    for (const rule of ticket.contract.penaltyRules) {
      switch (rule.penaltyCategory) {
        case PenaltyCategory.DEVICE_FAILURE:
          if (ticket.failureTimestamp) {
            const durationHours = await this.calculateDurationHours(
              ticket,
              new Date(ticket.failureTimestamp),
              new Date(ticket.resolutionTime),
              rule.workingHoursOnly,
            );
            const graceHours = rule.gracePeriodHours;
            if (durationHours > graceHours) {
              const penaltyDays = Math.ceil((durationHours - graceHours) / 24);
              const instrumentCount = ticket.instruments.length || 1;
              const amount = Number(rule.rate) * instrumentCount * penaltyDays;
              items.push({
                penaltyCategory: rule.penaltyCategory,
                description: `Device failure: ${penaltyDays} days beyond ${graceHours}h grace for ${instrumentCount} instrument(s)`,
                calculationDetails: { durationHours, graceHours, penaltyDays, instrumentCount, ratePerDay: Number(rule.rate) },
                quantity: penaltyDays * instrumentCount,
                rate: Number(rule.rate),
                amount,
              });
            }
          }
          break;

        case PenaltyCategory.SLA_BREACH:
        case PenaltyCategory.MTTR_DELAY:
        case PenaltyCategory.REPAIR_TIME_DELAY:
        case PenaltyCategory.REPLACEMENT_TIME_DELAY:
        case PenaltyCategory.RESPONSE_TIME_DELAY:
          for (const timer of ticket.slaTimers) {
            if (timer.elapsedHours > timer.targetHours) {
              const breachHours = timer.elapsedHours - timer.targetHours;
              const ruleMode = rule.calculationMode || 'HIGHEST';
              const countAll = rule.countAllHoursAfterBreach !== false;

              let penaltyAmount = 0;
              const applicableSlabs: any[] = [];
              let matched = false;

              for (const slab of rule.slabs) {
                const slabFromHours = slab.unit === 'DAYS' ? slab.fromHours * 24 : slab.fromHours;
                const slabToHours = slab.toHours === null ? null : (slab.unit === 'DAYS' ? slab.toHours * 24 : slab.toHours);

                if (breachHours >= slabFromHours && (slabToHours === null || breachHours < slabToHours)) {
                  matched = true;
                  if (ruleMode === 'CUMULATIVE') {
                    applicableSlabs.push(slab);
                  } else {
                    penaltyAmount = Number(slab.rate);
                    break;
                  }
                }
              }

              if (!matched && !countAll) {
                // When countAllHoursAfterBreach is false and no slab matched, do not apply generic rate.
              }

              if (ruleMode === 'CUMULATIVE' && applicableSlabs.length > 0) {
                penaltyAmount = applicableSlabs.reduce((sum, slab) => sum + Number(slab.rate), 0);
              }

              if (penaltyAmount > 0) {
                items.push({
                  penaltyCategory: rule.penaltyCategory,
                  description: `${rule.penaltyCategory} on "${timer.slaDimension}": ${breachHours.toFixed(2)}h over target of ${timer.targetHours}h (${ruleMode})`,
                  calculationDetails: { dimension: timer.slaDimension, breachHours, targetHours: timer.targetHours, mode: ruleMode, slabsCount: applicableSlabs.length },
                  quantity: 1,
                  rate: penaltyAmount,
                  amount: penaltyAmount,
                });
              }
            }
          }
          break;

        case PenaltyCategory.COMMUNICATION_FAILURE:
          if (ticket.failureType === 'COMMUNICATION_FAILURE' && ticket.failureTimestamp) {
            const durationHours = await this.calculateDurationHours(
              ticket,
              new Date(ticket.failureTimestamp),
              new Date(ticket.resolutionTime),
              rule.workingHoursOnly,
            );
            const failureDays = Math.ceil(durationHours / 24);
            const amount = Number(rule.rate) * failureDays;
            items.push({
              penaltyCategory: rule.penaltyCategory,
              description: `Communication failure: ${failureDays} days`,
              calculationDetails: { durationHours, failureDays, rate: Number(rule.rate) },
              quantity: failureDays,
              rate: Number(rule.rate),
              amount,
            });
          }
          break;

        case PenaltyCategory.MANPOWER_SHORTFALL:
        case PenaltyCategory.INSURANCE_DELAY:
        case PenaltyCategory.SPARE_NON_REPLENISHMENT:
        case PenaltyCategory.UPTIME_BELOW_98:
        case PenaltyCategory.CUSTOM:
          if (ticket.failureTimestamp) {
            const targetHours = rule.targetHours ?? 0;
            const durationHours = await this.calculateDurationHours(
              ticket,
              new Date(ticket.failureTimestamp),
              new Date(ticket.resolutionTime),
              rule.workingHoursOnly,
            );
            const breachHours = Math.max(0, durationHours - targetHours - rule.gracePeriodHours);
            if (breachHours > 0) {
              const unit = rule.calculationType === 'PER_DAY' ? 'day' : 'hour';
              const quantity = unit === 'day' ? Math.ceil(breachHours / 24) : breachHours;
              const amount = Number(rule.rate) * quantity;
              items.push({
                penaltyCategory: rule.penaltyCategory,
                description: `${rule.customLabel || rule.penaltyCategory}: ${quantity.toFixed(2)} ${unit}(s) beyond target`,
                calculationDetails: { durationHours, targetHours, graceHours: rule.gracePeriodHours, breachHours, rate: Number(rule.rate), unit },
                quantity,
                rate: Number(rule.rate),
                amount,
              });
            }
          }
          break;

        default:
          break;
      }
    }

    return items;
  }

  private async calculateDurationHours(
    ticket: any,
    start: Date,
    end: Date,
    workingHoursOnly: boolean,
  ): Promise<number> {
    if (workingHoursOnly && this.workingHoursService && ticket.contract?.workingHoursProfileId) {
      return this.workingHoursService.calculateWorkingHours(
        ticket.contract.workingHoursProfileId,
        start,
        end,
      );
    }
    return (end.getTime() - start.getTime()) / (1000 * 60 * 60) - ticket.totalPauseDuration;
  }

  async getAggregate(filters?: any) {
    const where: any = {};
    if (filters?.contractId) where.contractId = filters.contractId;
    if (filters?.vendorId) where.vendorId = filters.vendorId;
    if (filters?.billingCycle) where.billingCycle = filters.billingCycle;
    if (filters?.status) where.status = filters.status;

    const penalties = await this.prisma.penaltyCalculation.findMany({
      where,
      include: { items: true },
      orderBy: { calculationDate: 'desc' },
    });

    const totalPenalty = penalties.reduce((sum, p) => sum + Number(p.totalPenaltyAmount), 0);
    const totalCapped = penalties.reduce((sum, p) => sum + Number(p.cappedPenaltyAmount), 0);
    const totalWaived = penalties.reduce((sum, p) => sum + Number(p.waiverAmount), 0);
    const totalFinal = penalties.reduce((sum, p) => sum + Number(p.finalPenaltyAmount), 0);

    const byCategory: Record<string, { count: number; amount: number }> = {};
    for (const p of penalties) {
      for (const item of p.items) {
        if (!byCategory[item.penaltyCategory]) {
          byCategory[item.penaltyCategory] = { count: 0, amount: 0 };
        }
        byCategory[item.penaltyCategory].count++;
        byCategory[item.penaltyCategory].amount += Number(item.amount);
      }
    }

    return {
      totalPenalties: penalties.length,
      totalPenaltyAmount: totalPenalty,
      totalCappedAmount: totalCapped,
      totalWaivedAmount: totalWaived,
      totalFinalAmount: totalFinal,
      byCategory,
    };
  }
}
