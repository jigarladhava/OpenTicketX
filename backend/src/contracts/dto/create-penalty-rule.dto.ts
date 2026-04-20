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

  @IsOptional()
  @IsString()
  unit?: string;
}

export class CreatePenaltyRuleDto {
  @IsEnum(PenaltyCategory)
  penaltyCategory: PenaltyCategory;

  @IsOptional()
  @IsString()
  customLabel?: string;

  @IsEnum(PenaltyCalculationType)
  calculationType: PenaltyCalculationType;

  @IsOptional()
  @IsNumber()
  rate?: number;

  @IsOptional()
  @IsNumber()
  gracePeriodHours?: number;

  @IsOptional()
  @IsNumber()
  targetHours?: number;

  @IsOptional()
  @IsBoolean()
  workingHoursOnly?: boolean;

  @IsOptional()
  @IsBoolean()
  countAllHoursAfterBreach?: boolean;

  @IsOptional()
  @IsString()
  calculationMode?: string;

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
