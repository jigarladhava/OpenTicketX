import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PrismaService } from '../config/prisma.service';
import { PenaltiesService } from '../penalties/penalties.service';

@Injectable()
export class PenaltyCalculatorProcessor {
  private readonly logger = new Logger(PenaltyCalculatorProcessor.name);

  constructor(
    private prisma: PrismaService,
    private penaltiesService: PenaltiesService,
  ) {}

  @Cron('0 * * * *')
  async handleHourlyCalculation() {
    this.logger.debug('Checking for resolved/verified tickets needing penalty calculation...');
    try {
      const resolvedTickets = await this.prisma.ticket.findMany({
        where: {
          status: { in: ['RESOLVED', 'VERIFIED', 'CLOSED'] },
          ticketPenalties: { none: {} },
        },
        select: { id: true, ticketNumber: true },
      });

      if (resolvedTickets.length === 0) return;

      this.logger.log(`Found ${resolvedTickets.length} ticket(s) needing penalty calculation`);

      for (const ticket of resolvedTickets) {
        try {
          const result = await this.penaltiesService.calculateForTicket(ticket.id);
          const total = Array.isArray(result)
            ? result.reduce((sum, c) => sum + Number(c.totalPenaltyAmount), 0)
            : Number(result.totalPenaltyAmount);
          this.logger.log(`Penalty calculated for ${ticket.ticketNumber}: ₹${total.toFixed(2)}`);
        } catch (error) {
          this.logger.error(`Penalty calculation failed for ${ticket.ticketNumber}: ${error.message}`);
        }
      }
    } catch (error) {
      this.logger.error('Hourly penalty calculation failed', error);
    }
  }

  @Cron('0 0 * * *')
  async handleDailyAggregation() {
    this.logger.log('Running daily penalty aggregation...');
    try {
      const activeContracts = await this.prisma.contract.findMany({
        where: { status: 'ACTIVE' },
        select: { id: true },
      });

      for (const contract of activeContracts) {
        const penalties = await this.prisma.penaltyCalculation.findMany({
          where: {
            contractId: contract.id,
            status: { in: ['DRAFT', 'PENDING_REVIEW'] },
          },
        });

        if (penalties.length > 0) {
          await this.prisma.penaltyCalculation.updateMany({
            where: {
              contractId: contract.id,
              status: 'DRAFT',
            },
            data: { status: 'PENDING_REVIEW' },
          });
        }
      }

      this.logger.log('Daily penalty aggregation complete');
    } catch (error) {
      this.logger.error('Daily penalty aggregation failed', error);
    }
  }
}
