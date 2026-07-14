import { Test, TestingModule } from '@nestjs/testing';
import { PenaltiesService } from '../src/penalties/penalties.service';
import { PrismaService } from '../src/config/prisma.service';
import { NotFoundException } from '@nestjs/common';
import { PenaltyStatus } from '@prisma/client';

describe('PenaltiesService', () => {
  let service: PenaltiesService;
  let prismaMock: any;

  beforeEach(async () => {
    prismaMock = {
      penaltyCalculation: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        count: jest.fn(),
        update: jest.fn(),
        create: jest.fn(),
      },
      ticket: {
        findUnique: jest.fn(),
      },
      ticketPenalty: {
        create: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PenaltiesService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    service = module.get<PenaltiesService>(PenaltiesService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('findAll', () => {
    it('should return paginated penalties', async () => {
      prismaMock.penaltyCalculation.findMany.mockResolvedValue([{ id: 'p1' }]);
      prismaMock.penaltyCalculation.count.mockResolvedValue(1);

      const result = await service.findAll({ page: 1, limit: 10 } as any);
      expect(result.data).toHaveLength(1);
      expect(result.meta.total).toBe(1);
    });
  });

  describe('findOne', () => {
    it('should return a penalty', async () => {
      prismaMock.penaltyCalculation.findUnique.mockResolvedValue({ id: 'p1' });
      const result = await service.findOne('p1');
      expect(result.id).toBe('p1');
    });

    it('should throw NotFoundException if not found', async () => {
      prismaMock.penaltyCalculation.findUnique.mockResolvedValue(null);
      await expect(service.findOne('bad')).rejects.toThrow(NotFoundException);
    });
  });

  describe('review', () => {
    it('should review a penalty', async () => {
      prismaMock.penaltyCalculation.findUnique.mockResolvedValue({ id: 'p1', status: PenaltyStatus.DRAFT });
      prismaMock.penaltyCalculation.update.mockResolvedValue({ id: 'p1', status: PenaltyStatus.APPROVED });

      const result = await service.review('p1', { status: PenaltyStatus.APPROVED, remarks: 'Looks good' }, 'user1');
      expect(result.status).toBe(PenaltyStatus.APPROVED);
    });

    it('should throw NotFoundException if penalty not found', async () => {
      prismaMock.penaltyCalculation.findUnique.mockResolvedValue(null);
      await expect(service.review('bad', { status: PenaltyStatus.APPROVED }, 'user1')).rejects.toThrow(
        NotFoundException,
      );
    });

    it('should throw NotFoundException if status is not reviewable', async () => {
      prismaMock.penaltyCalculation.findUnique.mockResolvedValue({ id: 'p1', status: PenaltyStatus.APPROVED });
      await expect(service.review('p1', { status: PenaltyStatus.WAIVED }, 'user1')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('waive', () => {
    it('should waive an approved penalty', async () => {
      prismaMock.penaltyCalculation.findUnique.mockResolvedValue({
        id: 'p1',
        status: PenaltyStatus.APPROVED,
        cappedPenaltyAmount: 1000,
      });
      prismaMock.penaltyCalculation.update.mockResolvedValue({ id: 'p1', status: PenaltyStatus.WAIVED });

      const result = await service.waive('p1', { waiverReason: 'Goodwill', remarks: 'Waived' }, 'user1');
      expect(result.status).toBe(PenaltyStatus.WAIVED);
    });

    it('should throw NotFoundException if penalty is not approved', async () => {
      prismaMock.penaltyCalculation.findUnique.mockResolvedValue({ id: 'p1', status: PenaltyStatus.DRAFT });
      await expect(service.waive('p1', { waiverReason: 'Test' }, 'user1')).rejects.toThrow(NotFoundException);
    });
  });

  describe('getAggregate', () => {
    it('should return aggregated penalty data', async () => {
      prismaMock.penaltyCalculation.findMany.mockResolvedValue([
        {
          totalPenaltyAmount: 100,
          cappedPenaltyAmount: 80,
          waiverAmount: 20,
          finalPenaltyAmount: 60,
          items: [{ penaltyCategory: 'SLA_BREACH', amount: 80 }],
        },
      ]);

      const result = await service.getAggregate();
      expect(result.totalPenalties).toBe(1);
      expect(result.byCategory['SLA_BREACH'].count).toBe(1);
    });
  });
});
