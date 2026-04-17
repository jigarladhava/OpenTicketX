import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { SlaReportService } from './sla-report.service';
import { PenaltyReportService } from './penalty-report.service';
import { VendorReportService } from './vendor-report.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';

@ApiTags('Reports')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('reports')
export class ReportsController {
  constructor(
    private slaReportService: SlaReportService,
    private penaltyReportService: PenaltyReportService,
    private vendorReportService: VendorReportService,
  ) {}

  @Get('sla-breach')
  @ApiOperation({ summary: 'SLA breach report' })
  getSlaBreachReport(
    @Query('contractId') contractId?: string,
    @Query('vendorId') vendorId?: string,
    @Query('fromDate') fromDate?: string,
    @Query('toDate') toDate?: string,
  ) {
    return this.slaReportService.getBreachReport({ contractId, vendorId, fromDate, toDate });
  }

  @Get('penalty-summary')
  @ApiOperation({ summary: 'Penalty summary by billing cycle' })
  getPenaltySummary(
    @Query('contractId') contractId?: string,
    @Query('vendorId') vendorId?: string,
    @Query('billingCycle') billingCycle?: string,
  ) {
    return this.penaltyReportService.getSummary({ contractId, vendorId, billingCycle });
  }

  @Get('vendor-performance')
  @ApiOperation({ summary: 'Vendor scorecard' })
  getVendorPerformance(@Query('vendorId') vendorId?: string) {
    return this.vendorReportService.getPerformance(vendorId);
  }
}
