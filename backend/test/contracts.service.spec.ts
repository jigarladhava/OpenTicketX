import { Test, TestingModule } from '@nestjs/testing';
import { ContractsService } from '../src/contracts/contracts.service';
import { PrismaService } from '../src/config/prisma.service';
import { NotFoundException, ConflictException } from '@nestjs/common';

describe('ContractsService', () => {
  let service: ContractsService;
  let prismaMock: any;

  beforeEach(async () => {
    prismaMock = {
      contract: {
        findUnique: jest.fn(),
        findMany: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        count: jest.fn(),
      },
      contractSite: {
        deleteMany: jest.fn(),
        createMany: jest.fn(),
      },
      contractInstrument: {
        deleteMany: jest.fn(),
        createMany: jest.fn(),
      },
      contractPenaltyRule: {
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
      penaltySlab: {
        deleteMany: jest.fn(),
      },
      penaltyCalculation: {
        findMany: jest.fn(),
      },
      contractUser: {
        findUnique: jest.fn(),
        findMany: jest.fn(),
        create: jest.fn(),
        delete: jest.fn(),
      },
      user: {
        findUnique: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ContractsService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    service = module.get<ContractsService>(ContractsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should create a contract', async () => {
      prismaMock.contract.findUnique.mockResolvedValue(null);
      prismaMock.contract.create.mockResolvedValue({ id: 'c1', contractNumber: 'CNT-001' });

      const result = await service.create({
        contractNumber: 'CNT-001',
        contractName: 'Test Contract',
        vendorId: 'v1',
        tenderTypeId: 'tt1',
        startDate: '2025-01-01',
        endDate: '2025-12-31',
      } as any);

      expect(result.contractNumber).toBe('CNT-001');
    });

    it('should throw ConflictException if contract number exists', async () => {
      prismaMock.contract.findUnique.mockResolvedValue({ id: 'c1', contractNumber: 'CNT-001' });
      await expect(
        service.create({
          contractNumber: 'CNT-001',
          contractName: 'Test',
          vendorId: 'v1',
          tenderTypeId: 'tt1',
          startDate: '2025-01-01',
          endDate: '2025-12-31',
        } as any),
      ).rejects.toThrow(ConflictException);
    });
  });

  describe('findOne', () => {
    it('should return a contract', async () => {
      prismaMock.contract.findUnique.mockResolvedValue({ id: 'c1', contractNumber: 'CNT-001' });
      const result = await service.findOne('c1');
      expect(result.contractNumber).toBe('CNT-001');
    });

    it('should throw NotFoundException if not found', async () => {
      prismaMock.contract.findUnique.mockResolvedValue(null);
      await expect(service.findOne('bad')).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('should update a contract and replace sites/instruments', async () => {
      prismaMock.contract.findUnique.mockResolvedValue({ id: 'c1' });
      prismaMock.contractSite.deleteMany.mockResolvedValue({});
      prismaMock.contractSite.createMany.mockResolvedValue({});
      prismaMock.contractInstrument.deleteMany.mockResolvedValue({});
      prismaMock.contractInstrument.createMany.mockResolvedValue({});
      prismaMock.contract.update.mockResolvedValue({ id: 'c1', contractName: 'Updated' });

      const result = await service.update('c1', {
        contractName: 'Updated',
        siteIds: ['s1'],
        instrumentIds: ['i1'],
      } as any);
      expect(result.contractName).toBe('Updated');
    });

    it('should throw NotFoundException if contract not found', async () => {
      prismaMock.contract.findUnique.mockResolvedValue(null);
      await expect(service.update('bad', {} as any)).rejects.toThrow(NotFoundException);
    });
  });

  describe('assignUserToContract', () => {
    it('should assign a user to contract', async () => {
      prismaMock.contract.findUnique.mockResolvedValue({ id: 'c1' });
      prismaMock.user.findUnique.mockResolvedValue({ id: 'u1' });
      prismaMock.contractUser.findUnique.mockResolvedValue(null);
      prismaMock.contractUser.create.mockResolvedValue({ contractId: 'c1', userId: 'u1' });

      const result = await service.assignUserToContract('c1', { userId: 'u1' });
      expect(result.contractId).toBe('c1');
    });

    it('should throw ConflictException if user already assigned', async () => {
      prismaMock.contract.findUnique.mockResolvedValue({ id: 'c1' });
      prismaMock.user.findUnique.mockResolvedValue({ id: 'u1' });
      prismaMock.contractUser.findUnique.mockResolvedValue({ id: 'cu1' });

      await expect(service.assignUserToContract('c1', { userId: 'u1' })).rejects.toThrow(
        ConflictException,
      );
    });
  });

  describe('removeUserFromContract', () => {
    it('should remove user from contract', async () => {
      prismaMock.contractUser.findUnique.mockResolvedValue({ id: 'cu1' });
      prismaMock.contractUser.delete.mockResolvedValue({});

      const result = await service.removeUserFromContract('c1', 'u1');
      expect(result.message).toContain('removed');
    });

    it('should throw NotFoundException if assignment not found', async () => {
      prismaMock.contractUser.findUnique.mockResolvedValue(null);
      await expect(service.removeUserFromContract('c1', 'u1')).rejects.toThrow(NotFoundException);
    });
  });
});
