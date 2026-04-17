import { Test, TestingModule } from '@nestjs/testing';
import { VendorsService } from '../src/vendors/vendors.service';
import { PrismaService } from '../src/config/prisma.service';
import { ConflictException, NotFoundException } from '@nestjs/common';

describe('VendorsService', () => {
  let service: VendorsService;
  let prismaMock: any;

  beforeEach(async () => {
    prismaMock = {
      vendor: {
        findUnique: jest.fn(),
        findMany: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        count: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        VendorsService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();

    service = module.get<VendorsService>(VendorsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should create a vendor', async () => {
      const dto = { vendorCode: 'VND-001', vendorName: 'Test Vendor', vendorType: 'CONTRACTOR' as any };
      prismaMock.vendor.findUnique.mockResolvedValue(null);
      prismaMock.vendor.create.mockResolvedValue({ id: '1', ...dto, status: 'ACTIVE' });

      const result = await service.create(dto);
      expect(result.vendorCode).toBe('VND-001');
      expect(prismaMock.vendor.create).toHaveBeenCalled();
    });

    it('should throw ConflictException if vendor code exists', async () => {
      const dto = { vendorCode: 'VND-001', vendorName: 'Test', vendorType: 'CONTRACTOR' as any };
      prismaMock.vendor.findUnique.mockResolvedValue({ id: '1', ...dto });

      await expect(service.create(dto)).rejects.toThrow(ConflictException);
    });
  });

  describe('findOne', () => {
    it('should return a vendor', async () => {
      const vendor = { id: '1', vendorCode: 'VND-001', vendorName: 'Test' };
      prismaMock.vendor.findUnique.mockResolvedValue(vendor);

      const result = await service.findOne('1');
      expect(result.vendorCode).toBe('VND-001');
    });

    it('should throw NotFoundException if not found', async () => {
      prismaMock.vendor.findUnique.mockResolvedValue(null);
      await expect(service.findOne('999')).rejects.toThrow(NotFoundException);
    });
  });

  describe('findAll', () => {
    it('should return paginated vendors', async () => {
      const vendors = [{ id: '1', vendorName: 'Test' }];
      prismaMock.vendor.findMany.mockResolvedValue(vendors);
      prismaMock.vendor.count.mockResolvedValue(1);

      const result = await service.findAll({ page: 1, limit: 20 } as any);
      expect(result.data).toHaveLength(1);
      expect(result.meta.total).toBe(1);
    });
  });

  describe('updateStatus', () => {
    it('should update vendor status', async () => {
      prismaMock.vendor.findUnique.mockResolvedValue({ id: '1' });
      prismaMock.vendor.update.mockResolvedValue({ id: '1', status: 'INACTIVE' });

      const result = await service.updateStatus('1', 'INACTIVE' as any);
      expect(result.status).toBe('INACTIVE');
    });

    it('should throw NotFoundException if vendor not found', async () => {
      prismaMock.vendor.findUnique.mockResolvedValue(null);
      await expect(service.updateStatus('999', 'INACTIVE' as any)).rejects.toThrow(NotFoundException);
    });
  });
});
