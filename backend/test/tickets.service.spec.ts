import { Test, TestingModule } from '@nestjs/testing';
import { TicketsService } from '../src/tickets/tickets.service';
import { PrismaService } from '../src/config/prisma.service';
import { NotFoundException, ConflictException } from '@nestjs/common';

describe('TicketsService', () => {
  let service: TicketsService;
  let prismaMock: any;

  beforeEach(async () => {
    prismaMock = {
      contract: {
        findUnique: jest.fn(),
      },
      ticket: {
        findUnique: jest.fn(),
        findMany: jest.fn(),
        findFirst: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        count: jest.fn(),
        groupBy: jest.fn(),
      },
      ticketInstrument: {
        deleteMany: jest.fn(),
        createMany: jest.fn(),
      },
      ticketSLATimer: {
        findMany: jest.fn(),
      },
      sLAEventLog: {
        findMany: jest.fn(),
        count: jest.fn(),
      },
      ticketAssignmentHistory: {
        findMany: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TicketsService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    service = module.get<TicketsService>(TicketsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should create a ticket with contract SLA profile fallback', async () => {
      prismaMock.contract.findUnique.mockResolvedValue({
        id: 'c1',
        slaProfileId: 'sla1',
        slaProfile: { dimensions: [] },
      });
      prismaMock.ticket.create.mockResolvedValue({
        id: 't1',
        ticketNumber: 'TKT-2505-0001',
        subject: 'Test Ticket',
      });
      prismaMock.ticket.findFirst.mockResolvedValue(null);

      const result = await service.create(
        {
          contractId: 'c1',
          subject: 'Test Ticket',
          description: 'Desc',
          priority: 'HIGH',
        } as any,
        'user1',
      );

      expect(result.ticketNumber).toBe('TKT-2505-0001');
    });

    it('should throw NotFoundException if contract not found', async () => {
      prismaMock.contract.findUnique.mockResolvedValue(null);
      await expect(
        service.create({ contractId: 'bad', subject: 'Test' } as any, 'user1'),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('findAll', () => {
    it('should return paginated tickets', async () => {
      prismaMock.ticket.findMany.mockResolvedValue([{ id: 't1', subject: 'Test' }]);
      prismaMock.ticket.count.mockResolvedValue(1);

      const result = await service.findAll({ page: 1, limit: 10 } as any);
      expect(result.data).toHaveLength(1);
      expect(result.meta.total).toBe(1);
    });

    it('should handle status filter with exclusions', async () => {
      prismaMock.ticket.findMany.mockResolvedValue([]);
      prismaMock.ticket.count.mockResolvedValue(0);

      const result = await service.findAll({ page: 1, limit: 10 } as any, { status: '!CLOSED,!VERIFIED' });
      expect(result.data).toHaveLength(0);
    });
  });

  describe('findOne', () => {
    it('should return a ticket', async () => {
      const ticket = { id: 't1', subject: 'Test' };
      prismaMock.ticket.findUnique.mockResolvedValue(ticket);
      const result = await service.findOne('t1');
      expect(result.subject).toBe('Test');
    });

    it('should throw NotFoundException if ticket not found', async () => {
      prismaMock.ticket.findUnique.mockResolvedValue(null);
      await expect(service.findOne('bad')).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('should update a ticket', async () => {
      prismaMock.ticket.findUnique.mockResolvedValue({ id: 't1' });
      prismaMock.ticketInstrument.deleteMany.mockResolvedValue({});
      prismaMock.ticketInstrument.createMany.mockResolvedValue({});
      prismaMock.ticket.update.mockResolvedValue({ id: 't1', subject: 'Updated' });

      const result = await service.update('t1', { subject: 'Updated', instrumentIds: ['i1'] } as any);
      expect(result.subject).toBe('Updated');
    });

    it('should throw NotFoundException if ticket not found', async () => {
      prismaMock.ticket.findUnique.mockResolvedValue(null);
      await expect(service.update('bad', {} as any)).rejects.toThrow(NotFoundException);
    });
  });

  describe('getDashboardStats', () => {
    it('should return dashboard stats', async () => {
      prismaMock.ticket.count.mockResolvedValue(5);
      prismaMock.ticket.groupBy.mockResolvedValue([{ priority: 'HIGH', _count: { priority: 2 } }]);

      const result = await service.getDashboardStats();
      expect(result.totalActive).toBe(5);
      expect(result.byPriority).toHaveLength(1);
    });
  });
});
