import { IsString, IsOptional, IsEnum, IsNumber } from 'class-validator';
import { ProofType } from '@prisma/client';

export class UploadProofDto {
  @IsString()
  ticketId: string;

  @IsOptional()
  @IsString()
  siteVisitId?: string;

  @IsOptional()
  @IsEnum(ProofType)
  proofType?: ProofType;

  @IsOptional()
  @IsString()
  description?: string;
}
