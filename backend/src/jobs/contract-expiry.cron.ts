import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PrismaService } from '../config/prisma.service';
import { ContractStatus } from '@prisma/client';

@Injectable()
export class ContractExpiryCron {
  private readonly logger = new Logger(ContractExpiryCron.name);

  constructor(private prisma: PrismaService) {}

  @Cron('0 6 * * *')
  async handleContractExpiry() {
    this.logger.log('Checking for expired contracts...');
    try {
      const now = new Date();

      const result = await this.prisma.contract.updateMany({
        where: {
          status: ContractStatus.ACTIVE,
          endDate: { lt: now },
        },
        data: {
          status: ContractStatus.EXPIRED,
        },
      });

      if (result.count > 0) {
        this.logger.log(`Expired ${result.count} contract(s)`);
      }

      const upcoming = await this.prisma.contract.findMany({
        where: {
          status: ContractStatus.ACTIVE,
          endDate: {
            gte: now,
            lte: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000),
          },
        },
        include: {
          vendor: { select: { vendorName: true, email: true } },
        },
      });

      if (upcoming.length > 0) {
        this.logger.warn(`${upcoming.length} contract(s) expiring within 30 days`);
      }
    } catch (error) {
      this.logger.error('Contract expiry check failed', error);
    }
  }
}
