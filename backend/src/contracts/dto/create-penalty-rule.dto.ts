import { IsString, IsOptional, IsNumber, IsEnum, IsBoolean, IsArray } from 'class-validator';
import { PenaltyCategory, PenaltyCalculationType } from '@prisma/client';

export class PenaltySlabDto {
  @IsNumber()
  fromHours: number;

  @IsOptional()
  @IsNumber()
  toHours?: number;

  @IsNumber()
  rate: number;
}

export class CreatePenaltyRuleDto {
  @IsEnum(PenaltyCategory)
  penaltyCategory: PenaltyCategory;

  @IsEnum(PenaltyCalculationType)
  calculationType: PenaltyCalculationType;

  @IsNumber()
  rate: number;

  @IsOptional()
  @IsNumber()
  gracePeriodHours?: number;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsArray()
  slabs?: PenaltySlabDto[];
}
