import { IsString, IsOptional, IsEnum } from 'class-validator';
import { PenaltyStatus } from '@prisma/client';

export class ReviewPenaltyDto {
  @IsEnum(PenaltyStatus)
  status: PenaltyStatus;

  @IsOptional()
  @IsString()
  remarks?: string;
}

export class WaivePenaltyDto {
  @IsString()
  waiverReason: string;

  @IsOptional()
  @IsString()
  remarks?: string;
}
