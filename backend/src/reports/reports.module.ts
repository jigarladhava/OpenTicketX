import { Module } from '@nestjs/common';
import { SlaReportService } from './sla-report.service';
import { PenaltyReportService } from './penalty-report.service';
import { VendorReportService } from './vendor-report.service';
import { ReportsController } from './reports.controller';
import { PrismaService } from '../config/prisma.service';

@Module({
  controllers: [ReportsController],
  providers: [SlaReportService, PenaltyReportService, VendorReportService, PrismaService],
})
export class ReportsModule {}
