import { Injectable } from '@nestjs/common';

@Injectable()
export class ExifService {
  extractExifData(buffer: Buffer): Record<string, any> | null {
    return null;
  }

  extractGpsFromExif(exifData: Record<string, any>): { latitude: number; longitude: number } | null {
    return null;
  }

  calculateValidationScore(exifData: Record<string, any> | null, geoValid: boolean, timeValid: boolean): number {
    let score = 0;
    if (exifData && Object.keys(exifData).length > 0) score += 40;
    if (geoValid) score += 40;
    if (timeValid) score += 20;
    return score;
  }
}
