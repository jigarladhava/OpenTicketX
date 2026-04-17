import { Injectable } from '@nestjs/common';

@Injectable()
export class GeoFenceService {
  private readonly EARTH_RADIUS_KM = 6371;

  calculateDistance(
    lat1: number,
    lng1: number,
    lat2: number,
    lng2: number,
  ): number {
    const dLat = this.toRadians(lat2 - lat1);
    const dLng = this.toRadians(lng2 - lng1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.toRadians(lat1)) *
        Math.cos(this.toRadians(lat2)) *
        Math.sin(dLng / 2) *
        Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return this.EARTH_RADIUS_KM * c * 1000;
  }

  isWithinGeofence(
    checkLat: number,
    checkLng: number,
    siteLat: number,
    siteLng: number,
    radiusMeters: number,
  ): { isValid: boolean; distance: number } {
    const distance = this.calculateDistance(checkLat, checkLng, siteLat, siteLng);
    return { isValid: distance <= radiusMeters, distance };
  }

  private toRadians(degrees: number): number {
    return degrees * (Math.PI / 180);
  }
}
