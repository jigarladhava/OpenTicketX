import { Module } from '@nestjs/common';
import { ProofService } from './proof.service';
import { ProofController } from './proof.controller';
import { ExifService } from './exif.service';
import { PrismaService } from '../config/prisma.service';

@Module({
  controllers: [ProofController],
  providers: [ProofService, ExifService, PrismaService],
  exports: [ProofService],
})
export class ProofModule {}
