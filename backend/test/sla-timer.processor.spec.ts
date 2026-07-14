import { Test, TestingModule } from '@nestjs/testing';
import { SlaTimerProcessor } from '../src/sla/sla-timer.processor';
import { PrismaService } from '../src/config/prisma.service';
import { WorkingHoursService } from '../src/working-hours/working-hours.service';

describe('SlaTimerProcessor', () => {
  let processor: SlaTimerProcessor;
  let prismaMock: any;
  let workingHoursMock: any;

  beforeEach(async () => {
    prismaMock = {
      ticket: {
        findMany: jest.fn(),
        update: jest.fn(),
      },
      ticketSLATimer: {
        update: jest.fn(),
      },
      sLADimension: {
        findFirst: jest.fn(),
      },
      sLAEventLog: {
        createMany: jest.fn(),
      },
    };

    workingHoursMock = {
      calculateWorkingHours: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SlaTimerProcessor,
        { provide: PrismaService, useValue: prismaMock },
        { provide: WorkingHoursService, useValue: workingHoursMock },
      ],
    }).compile();

    processor = module.get<SlaTimerProcessor>(SlaTimerProcessor);
  });

  it('should be defined', () => {
    expect(processor).toBeDefined();
  });

  describe('processAllActiveTimers', () => {
    it('should process timers with calendar hours and no breach', async () => {
      const startedAt = new Date(Date.now() - 1000 * 60 * 60); // 1 hour ago
      prismaMock.ticket.findMany.mockResolvedValue([
        {
          id: 't1',
          slaProfileId: 'sla1',
          totalPauseDuration: 0,
          slaTimers: [
            { id: 'timer1', slaDimension: 'Response', targetHours: 4, startedAt, status: 'ON_TRACK' },
          ],
          contract: { workingHoursProfileId: null },
        },
      ]);
      prismaMock.sLADimension.findFirst.mockResolvedValue({
        calculationType: 'CALENDAR_HOURS',
        warningPercent: 75,
      });
      prismaMock.ticketSLATimer.update.mockResolvedValue({});
      prismaMock.ticket.update.mockResolvedValue({});
      prismaMock.sLAEventLog.createMany.mockResolvedValue({});

      const result = await processor.processAllActiveTimers();
      expect(result.ticketsProcessed).toBe(1);
      expect(result.totalTimersUpdated).toBe(1);
      expect(result.totalBreaches).toBe(0);
    });

    it('should detect a breached timer', async () => {
      const startedAt = new Date(Date.now() - 1000 * 60 * 60 * 10); // 10 hours ago
      prismaMock.ticket.findMany.mockResolvedValue([
        {
          id: 't1',
          slaProfileId: 'sla1',
          totalPauseDuration: 0,
          slaTimers: [
            { id: 'timer1', slaDimension: 'Response', targetHours: 4, startedAt, status: 'ON_TRACK' },
          ],
          contract: { workingHoursProfileId: null },
        },
      ]);
      prismaMock.sLADimension.findFirst.mockResolvedValue({
        calculationType: 'CALENDAR_HOURS',
        warningPercent: 75,
      });
      prismaMock.ticketSLATimer.update.mockResolvedValue({});
      prismaMock.ticket.update.mockResolvedValue({});
      prismaMock.sLAEventLog.createMany.mockResolvedValue({});

      const result = await processor.processAllActiveTimers();
      expect(result.totalBreaches).toBe(1);
    });

    it('should use working hours calculation when profile is set', async () => {
      const startedAt = new Date(Date.now() - 1000 * 60 * 60 * 2);
      prismaMock.ticket.findMany.mockResolvedValue([
        {
          id: 't1',
          slaProfileId: 'sla1',
          totalPauseDuration: 0,
          slaTimers: [
            { id: 'timer1', slaDimension: 'Resolution', targetHours: 8, startedAt, status: 'ON_TRACK' },
          ],
          contract: { workingHoursProfileId: 'whp1' },
        },
      ]);
      prismaMock.sLADimension.findFirst.mockResolvedValue({
        calculationType: 'WORKING_HOURS',
        warningPercent: 80,
      });
      workingHoursMock.calculateWorkingHours.mockResolvedValue(1.5);
      prismaMock.ticketSLATimer.update.mockResolvedValue({});
      prismaMock.ticket.update.mockResolvedValue({});
      prismaMock.sLAEventLog.createMany.mockResolvedValue({});

      const result = await processor.processAllActiveTimers();
      expect(result.ticketsProcessed).toBe(1);
      expect(workingHoursMock.calculateWorkingHours).toHaveBeenCalledWith('whp1', startedAt, expect.any(Date));
    });

    it('should return empty result when no active tickets', async () => {
      prismaMock.ticket.findMany.mockResolvedValue([]);

      const result = await processor.processAllActiveTimers();
      expect(result.ticketsProcessed).toBe(0);
      expect(result.totalTimersUpdated).toBe(0);
    });
  });
});
