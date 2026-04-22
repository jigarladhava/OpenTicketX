import { Module } from '@nestjs/common';
import { AppConfigModule } from './config/config.module';
import { PrismaService } from './config/prisma.service';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { VendorsModule } from './vendors/vendors.module';
import { TenderTypesModule } from './tender-types/tender-types.module';
import { SitesModule } from './sites/sites.module';
import { InstrumentsModule } from './instruments/instruments.module';
import { ContractsModule } from './contracts/contracts.module';
import { SlaProfilesModule } from './sla-profiles/sla-profiles.module';
import { WorkingHoursModule } from './working-hours/working-hours.module';
import { TicketsModule } from './tickets/tickets.module';
import { SiteVisitsModule } from './site-visits/site-visits.module';
import { SlaModule } from './sla/sla.module';
import { ProofModule } from './proof/proof.module';
import { PenaltiesModule } from './penalties/penalties.module';
import { NotificationsModule } from './notifications/notifications.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { ReportsModule } from './reports/reports.module';
import { JobsModule } from './jobs/jobs.module';
import { IntegrationsModule } from './integrations/integrations.module';
import { StagesModule } from './stages/stages.module';

@Module({
  imports: [
    AppConfigModule,
    AuthModule,
    UsersModule,
    VendorsModule,
    TenderTypesModule,
    SitesModule,
    InstrumentsModule,
    ContractsModule,
    SlaProfilesModule,
    WorkingHoursModule,
    TicketsModule,
    SiteVisitsModule,
    SlaModule,
    ProofModule,
    PenaltiesModule,
    NotificationsModule,
    DashboardModule,
    ReportsModule,
    JobsModule,
    IntegrationsModule,
    StagesModule,
  ],
  providers: [PrismaService],
})
export class AppModule {}
