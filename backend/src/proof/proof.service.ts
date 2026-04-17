import {
  Injectable,
  NotFoundException,
  StreamableFile,
} from '@nestjs/common';
import { PrismaService } from '../config/prisma.service';
import { ExifService } from './exif.service';
import * as Minio from 'minio';
import { Readable } from 'stream';

@Injectable()
export class ProofService {
  private minioClient: Minio.Client | null = null;

  constructor(
    private prisma: PrismaService,
    private exifService: ExifService,
  ) {
    const endpoint = process.env.MINIO_ENDPOINT ?? 'localhost';
    const port = parseInt(process.env.MINIO_PORT ?? '9000', 10);
    const accessKey = process.env.MINIO_ACCESS_KEY ?? 'minioadmin';
    const secretKey = process.env.MINIO_SECRET_KEY ?? 'minioadmin';

    try {
      this.minioClient = new Minio.Client({
        endPoint: endpoint,
        port,
        useSSL: false,
        accessKey,
        secretKey,
      });
    } catch {
      this.minioClient = null;
    }
  }

  async upload(
    file: { buffer: Buffer; originalname: string; mimetype: string; size: number },
    ticketId: string,
    userId: string,
    siteVisitId?: string,
    proofType: string = 'PHOTO',
    description?: string,
  ) {
    const ticket = await this.prisma.ticket.findUnique({ where: { id: ticketId } });
    if (!ticket) throw new NotFoundException(`Ticket ${ticketId} not found`);

    const bucketName = process.env.MINIO_BUCKET ?? 'ticket-proof';
    if (this.minioClient) {
      try {
        const exists = await this.minioClient.bucketExists(bucketName);
        if (!exists) {
          await this.minioClient.makeBucket(bucketName);
        }
      } catch {}
    }

    const fileName = `${ticketId}/${Date.now()}-${file.originalname}`;
    const filePath = bucketName + '/' + fileName;

    if (this.minioClient) {
      try {
        await this.minioClient.putObject(
          bucketName,
          fileName,
          file.buffer,
          file.size,
          { 'Content-Type': file.mimetype },
        );
      } catch {}
    }

    const exifData = this.exifService.extractExifData(file.buffer);
    let latitude: number | null = null;
    let longitude: number | null = null;

    if (exifData) {
      const gps = this.exifService.extractGpsFromExif(exifData);
      if (gps) {
        latitude = gps.latitude;
        longitude = gps.longitude;
      }
    }

    const geoValid = latitude !== null && longitude !== null;
    const timeValid = true;
    const validationScore = this.exifService.calculateValidationScore(exifData, geoValid, timeValid);

    const fileHash = await this.hashBuffer(file.buffer);

    return this.prisma.proofEvidence.create({
      data: {
        ticketId,
        siteVisitId: siteVisitId ?? null,
        uploadedById: userId,
        proofType: proofType as any,
        fileName,
        originalName: file.originalname,
        filePath,
        fileSize: file.size,
        mimeType: file.mimetype,
        fileHash,
        exifData: exifData ?? undefined,
        validationScore,
        latitude,
        longitude,
        capturedAt: new Date(),
        description,
      },
    });
  }

  async findByTicket(ticketId: string) {
    return this.prisma.proofEvidence.findMany({
      where: { ticketId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const proof = await this.prisma.proofEvidence.findUnique({ where: { id } });
    if (!proof) throw new NotFoundException(`Proof ${id} not found`);
    return proof;
  }

  async getFile(id: string): Promise<StreamableFile> {
    const proof = await this.findOne(id);

    if (this.minioClient) {
      try {
        const stream = await this.minioClient.getObject(
          proof.filePath.split('/')[0],
          proof.filePath.split('/').slice(1).join('/'),
        );
        return new StreamableFile(stream as Readable);
      } catch {}
    }

    throw new NotFoundException('File storage not configured');
  }

  private async hashBuffer(buffer: Buffer): Promise<string> {
    const crypto = await import('crypto');
    return crypto.createHash('sha256').update(buffer).digest('hex');
  }
}
