import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { PrismaService } from '../config/prisma.service';
import { WorkingHoursService } from '../working-hours/working-hours.service';

@Injectable()
export class StageTimerCron {
  private readonly logger = new Logger(StageTimerCron.name);

  constructor(
    private prisma: PrismaService,
    private workingHoursService: WorkingHoursService,
  ) {}

  @Cron('* * * * *')
  async handleStageTimerUpdate() {
    this.logger.debug('Running stage timer update...');
    try {
      const activeStages = await this.prisma.ticketStage.findMany({
        where: { status: 'ACTIVE' },
        include: {
          ticket: {
            include: {
              contract: {
                include: {
                  workingHoursProfile: true,
                },
              },
            },
          },
          stage: true,
        },
      });

      let updatedCount = 0;

      for (const stage of activeStages) {
        const elapsed = await this.calculateElapsedHours(stage);
        
        if (elapsed > stage.targetHours) {
          await this.prisma.sLAEventLog.create({
            data: {
              ticketId: stage.ticketId,
              eventType: 'WARNING',
              remarks: `Stage "${stage.stage.stageName}" exceeded target: ${elapsed.toFixed(1)}h / ${stage.targetHours}h`,
              eventTimestamp: new Date(),
            },
          });
        }

        await this.prisma.ticketStage.update({
          where: { id: stage.id },
          data: { elapsedHours: elapsed },
        });
        updatedCount++;
      }

      if (updatedCount > 0) {
        this.logger.log(`Stage timers: ${updatedCount} stages updated`);
      }
    } catch (error) {
      this.logger.error('Stage timer update failed', error);
    }
  }

  private async calculateElapsedHours(stage: any): Promise<number> {
    const now = new Date();
    const startTime = new Date(stage.startedAt);

    if (stage.stage.calculationType === 'WORKING_HOURS' && stage.ticket.contract.workingHoursProfileId) {
      return this.workingHoursService.calculateWorkingHours(
        stage.ticket.contract.workingHoursProfileId,
        startTime,
        now,
      );
    }

    return (now.getTime() - startTime.getTime()) / (1000 * 60 * 60);
  }

  @Cron('0 * * * *')
  async handleStageBreachCheck() {
    this.logger.debug('Running stage breach check...');
    try {
      const breachedStages = await this.prisma.ticketStage.findMany({
        where: {
          status: 'ACTIVE',
          elapsedHours: { gt: 0 },
        },
        include: {
          ticket: { include: { contract: true } },
          stage: true,
        },
      });

      const now = new Date();
      for (const stage of breachedStages) {
        if (stage.elapsedHours != null && stage.elapsedHours > stage.targetHours) {
          const breachHours = stage.elapsedHours - stage.targetHours;
          
          const existingLog = await this.prisma.sLAEventLog.findFirst({
            where: {
              ticketId: stage.ticketId,
              eventType: 'STAGE_BREACHED',
              remarks: { contains: stage.stage.stageKey },
            },
            orderBy: { eventTimestamp: 'desc' },
          });

          const lastBreachLog = existingLog ? new Date(existingLog.eventTimestamp) : null;
          const hoursSinceLastLog = lastBreachLog 
            ? (now.getTime() - lastBreachLog.getTime()) / (1000 * 60 * 60)
            : null;

          if (!lastBreachLog || (hoursSinceLastLog && hoursSinceLastLog >= 1)) {
            await this.prisma.sLAEventLog.create({
              data: {
                ticketId: stage.ticketId,
                eventType: 'STAGE_BREACHED',
                remarks: `Stage "${stage.stage.stageName}" breached by ${breachHours.toFixed(1)}h`,
                eventTimestamp: now,
              },
            });

            await this.prisma.ticket.update({
              where: { id: stage.ticketId },
              data: { slaStatus: 'BREACHED' },
            });
          }
        }
      }
    } catch (error) {
      this.logger.error('Stage breach check failed', error);
    }
  }
}