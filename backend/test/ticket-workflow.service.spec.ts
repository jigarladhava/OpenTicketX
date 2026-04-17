import { Test, TestingModule } from '@nestjs/testing';
import { TicketsService } from '../src/tickets/tickets.service';
import { TicketWorkflowService } from '../src/tickets/ticket-workflow.service';
import { PrismaService } from '../src/config/prisma.service';
import { NotFoundException, BadRequestException } from '@nestjs/common';

describe('TicketWorkflowService', () => {
  let service: TicketWorkflowService;
  let prismaMock: any;

  beforeEach(async () => {
    prismaMock = {
      ticket: {
        findUnique: jest.fn(),
        update: jest.fn(),
      },
      ticketSLATimer: {
        createMany: jest.fn(),
        updateMany: jest.fn(),
      },
      sLAEventLog: {
        createMany: jest.fn(),
        create: jest.fn(),
      },
      $transaction: jest.fn((ops: any[]) => Promise.all(ops.map((op: any) => op))),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        TicketWorkflowService,
        TicketsService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    service = module.get<TicketWorkflowService>(TicketWorkflowService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('canTransition', () => {
    it('should allow NEW -> ASSIGNED', () => {
      expect(service.canTransition('NEW' as any, 'ASSIGNED' as any)).toBe(true);
    });

    it('should allow ASSIGNED -> SITE_VISIT_STARTED', () => {
      expect(service.canTransition('ASSIGNED' as any, 'SITE_VISIT_STARTED' as any)).toBe(true);
    });

    it('should allow UNDER_RECTIFICATION -> RESOLVED', () => {
      expect(service.canTransition('UNDER_RECTIFICATION' as any, 'RESOLVED' as any)).toBe(true);
    });

    it('should allow RESOLVED -> VERIFIED', () => {
      expect(service.canTransition('RESOLVED' as any, 'VERIFIED' as any)).toBe(true);
    });

    it('should allow VERIFIED -> CLOSED', () => {
      expect(service.canTransition('VERIFIED' as any, 'CLOSED' as any)).toBe(true);
    });

    it('should not allow NEW -> CLOSED directly', () => {
      expect(service.canTransition('NEW' as any, 'CLOSED' as any)).toBe(false);
    });

    it('should not allow NEW -> RESOLVED', () => {
      expect(service.canTransition('NEW' as any, 'RESOLVED' as any)).toBe(false);
    });

    it('should allow CLOSED -> NEW (reopen)', () => {
      expect(service.canTransition('CLOSED' as any, 'NEW' as any)).toBe(true);
    });

    it('should allow UNDER_RECTIFICATION -> WAITING', () => {
      expect(service.canTransition('UNDER_RECTIFICATION' as any, 'WAITING' as any)).toBe(true);
    });

    it('should allow WAITING -> UNDER_RECTIFICATION', () => {
      expect(service.canTransition('WAITING' as any, 'UNDER_RECTIFICATION' as any)).toBe(true);
    });
  });

  describe('transition', () => {
    it('should throw NotFoundException for missing ticket', async () => {
      prismaMock.ticket.findUnique.mockResolvedValue(null);
      await expect(service.transition('x', 'ASSIGNED' as any, 'user1')).rejects.toThrow(NotFoundException);
    });

    it('should throw BadRequestException for invalid transition', async () => {
      prismaMock.ticket.findUnique.mockResolvedValue({ id: '1', status: 'NEW', contract: {} });
      await expect(service.transition('1', 'CLOSED' as any, 'user1')).rejects.toThrow(BadRequestException);
    });
  });
});
