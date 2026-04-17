import { Module } from '@nestjs/common';
import { SiteVisitsService } from './site-visits.service';
import { SiteVisitsController } from './site-visits.controller';
import { GeoFenceService } from './geo-fence.service';
import { PrismaService } from '../config/prisma.service';

@Module({
  controllers: [SiteVisitsController],
  providers: [SiteVisitsService, GeoFenceService, PrismaService],
  exports: [SiteVisitsService, GeoFenceService],
})
export class SiteVisitsModule {}
