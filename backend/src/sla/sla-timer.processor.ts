import { Injectable, Optional, Inject } from '@nestjs/common';
import { PrismaService } from '../config/prisma.service';
import { WorkingHoursService } from '../working-hours/working-hours.service';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class SlaTimerProcessor {
  constructor(
    private prisma: PrismaService,
    private workingHoursService: WorkingHoursService,
    @Optional() @Inject(NotificationsService) private notificationsService?: NotificationsService,
  ) {}

  async processAllActiveTimers() {
    const activeTickets = await this.prisma.ticket.findMany({
      where: {
        status: { in: ['ASSIGNED', 'SITE_VISIT_STARTED', 'UNDER_RECTIFICATION'] },
        isSlaPaused: false,
      },
      include: {
        slaTimers: { where: { status: { not: 'BREACHED' } } },
        contract: { include: { workingHoursProfile: true } },
      },
    });

    const results: { ticketId: string; timersUpdated: number; breaches: number; warnings: number }[] = [];

    for (const ticket of activeTickets) {
      let breaches = 0;
      let warnings = 0;
      const timerUpdates: Promise<any>[] = [];
      const timerState: { timer: any; elapsed: number; newStatus: 'ON_TRACK' | 'WARNING' | 'BREACHED' }[] = [];

      for (const timer of ticket.slaTimers) {
        const dimension = await this.prisma.sLADimension.findFirst({
          where: {
            profileId: ticket.slaProfileId ?? '',
            dimensionName: timer.slaDimension,
          },
        });

        let elapsed: number;
        if (dimension?.calculationType === 'WORKING_HOURS' && ticket.contract?.workingHoursProfileId) {
          elapsed = await this.workingHoursService.calculateWorkingHours(
            ticket.contract.workingHoursProfileId,
            timer.startedAt,
            new Date(),
          );
        } else {
          elapsed =
            (Date.now() - new Date(timer.startedAt).getTime()) / (1000 * 60 * 60) -
            ticket.totalPauseDuration;
        }

        const remaining = Math.max(0, timer.targetHours - elapsed);
        let newStatus: 'ON_TRACK' | 'WARNING' | 'BREACHED' = 'ON_TRACK';

        if (elapsed >= timer.targetHours) {
          newStatus = 'BREACHED';
          breaches++;
        } else if (dimension && elapsed >= timer.targetHours * (dimension.warningPercent / 100)) {
          newStatus = 'WARNING';
          warnings++;
        }

        timerState.push({ timer, elapsed, newStatus });

        timerUpdates.push(
          this.prisma.ticketSLATimer.update({
            where: { id: timer.id },
            data: {
              elapsedHours: elapsed,
              remainingHours: remaining,
              status: newStatus,
              lastUpdatedAt: new Date(),
            },
          }),
        );
      }

      await Promise.all(timerUpdates);

      let slaStatus: 'ON_TRACK' | 'WARNING' | 'BREACHED' = 'ON_TRACK';
      if (breaches > 0) slaStatus = 'BREACHED';
      else if (warnings > 0) slaStatus = 'WARNING';

      await this.prisma.ticket.update({
        where: { id: ticket.id },
        data: { slaStatus },
      });

      const slaEvents: any[] = [];
      for (const { timer, elapsed, newStatus } of timerState) {
        if (newStatus === 'BREACHED' && timer.status !== 'BREACHED') {
          slaEvents.push({
            ticketId: ticket.id,
            eventType: 'BREACHED',
            slaDimension: timer.slaDimension,
            triggeredBySystem: true,
            elapsedHours: elapsed,
            remainingHours: 0,
            remarks: `SLA dimension "${timer.slaDimension}" breached`,
          });

          if (this.notificationsService) {
            try {
              await this.notificationsService.notifySlaBreached(ticket.id, timer.slaDimension);
            } catch {}
          }
        } else if (newStatus === 'WARNING' && timer.status !== 'WARNING') {
          const percent = Math.round((elapsed / timer.targetHours) * 100);
          slaEvents.push({
            ticketId: ticket.id,
            eventType: 'WARNING',
            slaDimension: timer.slaDimension,
            triggeredBySystem: true,
            elapsedHours: elapsed,
            remainingHours: timer.targetHours - elapsed,
            remarks: `SLA dimension "${timer.slaDimension}" at ${percent}%`,
          });

          if (this.notificationsService) {
            try {
              await this.notificationsService.notifySlaWarning(ticket.id, timer.slaDimension, percent);
            } catch {}
          }
        }
      }

      if (slaEvents.length > 0) {
        await this.prisma.sLAEventLog.createMany({ data: slaEvents });
      }

      results.push({
        ticketId: ticket.id,
        timersUpdated: ticket.slaTimers.length,
        breaches,
        warnings,
      });
    }

    return {
      ticketsProcessed: activeTickets.length,
      totalTimersUpdated: results.reduce((sum, r) => sum + r.timersUpdated, 0),
      totalBreaches: results.reduce((sum, r) => sum + r.breaches, 0),
      totalWarnings: results.reduce((sum, r) => sum + r.warnings, 0),
      results,
    };
  }
}
