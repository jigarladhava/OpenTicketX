import { Test, TestingModule } from '@nestjs/testing';
import { SiteVisitsService } from '../src/site-visits/site-visits.service';
import { GeoFenceService } from '../src/site-visits/geo-fence.service';
import { PrismaService } from '../src/config/prisma.service';
import { NotFoundException, BadRequestException } from '@nestjs/common';

describe('SiteVisitsService', () => {
  let service: SiteVisitsService;
  let prismaMock: any;
  let geoFenceMock: any;

  beforeEach(async () => {
    prismaMock = {
      ticket: {
        findUnique: jest.fn(),
      },
      siteVisit: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        count: jest.fn(),
      },
    };

    geoFenceMock = {
      isWithinGeofence: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SiteVisitsService,
        { provide: PrismaService, useValue: prismaMock },
        { provide: GeoFenceService, useValue: geoFenceMock },
      ],
    }).compile();

    service = module.get<SiteVisitsService>(SiteVisitsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('should create a site visit within geofence', async () => {
      prismaMock.ticket.findUnique.mockResolvedValue({
        id: 't1',
        siteLocation: { latitude: 19.076, longitude: 72.8777, geoFenceRadius: 100 },
      });
      geoFenceMock.isWithinGeofence.mockReturnValue({ isValid: true, distance: 50 });
      prismaMock.siteVisit.create.mockResolvedValue({ id: 'sv1', ticketId: 't1' });

      const result = await service.create(
        { ticketId: 't1', checkInLat: 19.076, checkInLng: 72.8777 } as any,
        'user1',
      );
      expect(result.ticketId).toBe('t1');
    });

    it('should throw BadRequestException if outside geofence without override', async () => {
      prismaMock.ticket.findUnique.mockResolvedValue({
        id: 't1',
        siteLocation: { latitude: 19.076, longitude: 72.8777, geoFenceRadius: 100 },
      });
      geoFenceMock.isWithinGeofence.mockReturnValue({ isValid: false, distance: 500 });

      await expect(
        service.create({ ticketId: 't1', checkInLat: 19.2, checkInLng: 73.0 } as any, 'user1'),
      ).rejects.toThrow(BadRequestException);
    });

    it('should create a site visit outside geofence with override reason', async () => {
      prismaMock.ticket.findUnique.mockResolvedValue({
        id: 't1',
        siteLocation: { latitude: 19.076, longitude: 72.8777, geoFenceRadius: 100 },
      });
      geoFenceMock.isWithinGeofence.mockReturnValue({ isValid: false, distance: 500 });
      prismaMock.siteVisit.create.mockResolvedValue({ id: 'sv1', ticketId: 't1' });

      const result = await service.create(
        { ticketId: 't1', checkInLat: 19.2, checkInLng: 73.0, geoOverrideReason: 'GPS issue' } as any,
        'user1',
      );
      expect(result.ticketId).toBe('t1');
    });

    it('should throw NotFoundException if ticket not found', async () => {
      prismaMock.ticket.findUnique.mockResolvedValue(null);
      await expect(service.create({ ticketId: 'bad' } as any, 'user1')).rejects.toThrow(NotFoundException);
    });
  });

  describe('checkIn', () => {
    it('should check in successfully', async () => {
      prismaMock.siteVisit.findUnique.mockResolvedValue({
        id: 'sv1',
        checkInTime: null,
        ticket: { siteLocation: { latitude: 19.076, longitude: 72.8777, geoFenceRadius: 100 } },
      });
      geoFenceMock.isWithinGeofence.mockReturnValue({ isValid: true, distance: 10 });
      prismaMock.siteVisit.update.mockResolvedValue({ id: 'sv1', checkInTime: new Date() });

      const result = await service.checkIn('sv1', { latitude: 19.076, longitude: 72.8777 } as any, 'user1');
      expect(result.checkInTime).toBeDefined();
    });

    it('should throw BadRequestException if already checked in', async () => {
      prismaMock.siteVisit.findUnique.mockResolvedValue({
        id: 'sv1',
        checkInTime: new Date(),
        ticket: { siteLocation: null },
      });

      await expect(service.checkIn('sv1', { latitude: 19.076, longitude: 72.8777 } as any, 'user1')).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw BadRequestException if outside geofence without override', async () => {
      prismaMock.siteVisit.findUnique.mockResolvedValue({
        id: 'sv1',
        checkInTime: null,
        ticket: { siteLocation: { latitude: 19.076, longitude: 72.8777, geoFenceRadius: 100 } },
      });
      geoFenceMock.isWithinGeofence.mockReturnValue({ isValid: false, distance: 500 });

      await expect(service.checkIn('sv1', { latitude: 19.2, longitude: 73.0 } as any, 'user1')).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('checkOut', () => {
    it('should check out successfully', async () => {
      prismaMock.siteVisit.findUnique.mockResolvedValue({
        id: 'sv1',
        checkInTime: new Date(),
        checkOutTime: null,
      });
      prismaMock.siteVisit.update.mockResolvedValue({ id: 'sv1', checkOutTime: new Date() });

      const result = await service.checkOut('sv1', { latitude: 19.076, longitude: 72.8777 } as any);
      expect(result.checkOutTime).toBeDefined();
    });

    it('should throw BadRequestException if not checked in', async () => {
      prismaMock.siteVisit.findUnique.mockResolvedValue({
        id: 'sv1',
        checkInTime: null,
        checkOutTime: null,
      });

      await expect(service.checkOut('sv1', {} as any)).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException if already checked out', async () => {
      prismaMock.siteVisit.findUnique.mockResolvedValue({
        id: 'sv1',
        checkInTime: new Date(),
        checkOutTime: new Date(),
      });

      await expect(service.checkOut('sv1', {} as any)).rejects.toThrow(BadRequestException);
    });
  });
});
