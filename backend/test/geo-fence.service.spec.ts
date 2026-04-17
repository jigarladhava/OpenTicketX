import { GeoFenceService } from '../src/site-visits/geo-fence.service';

describe('GeoFenceService', () => {
  let service: GeoFenceService;

  beforeEach(() => {
    service = new GeoFenceService();
  });

  describe('calculateDistance', () => {
    it('should return 0 for same coordinates', () => {
      const distance = service.calculateDistance(19.076, 72.8777, 19.076, 72.8777);
      expect(distance).toBeCloseTo(0, 0);
    });

    it('should calculate distance between Mumbai and Pune (~120km)', () => {
      const distance = service.calculateDistance(19.076, 72.8777, 18.5204, 73.8567);
      expect(distance).toBeGreaterThan(100000);
      expect(distance).toBeLessThan(150000);
    });
  });

  describe('isWithinGeofence', () => {
    it('should return true when within radius', () => {
      const result = service.isWithinGeofence(19.076, 72.8777, 19.076, 72.8777, 100);
      expect(result.isValid).toBe(true);
      expect(result.distance).toBeLessThan(100);
    });

    it('should return false when outside radius', () => {
      const result = service.isWithinGeofence(19.076, 72.8777, 19.150, 72.950, 100);
      expect(result.isValid).toBe(false);
      expect(result.distance).toBeGreaterThan(100);
    });
  });
});
