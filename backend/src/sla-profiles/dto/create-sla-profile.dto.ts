import { IsString, IsOptional, IsBoolean, IsArray, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { CalculationType } from '@prisma/client';

export class SLADimensionDto {
  @IsString()
  dimensionName: string;

  @IsOptional()
  @Type(() => Number)
  targetHours: number;

  @IsOptional()
  calculationType?: CalculationType;

  @IsOptional()
  @Type(() => Number)
  warningPercent?: number;

  @IsOptional()
  @Type(() => Number)
  sortOrder?: number;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}

export class CreateSLAProfileDto {
  @IsString()
  profileName: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SLADimensionDto)
  dimensions?: SLADimensionDto[];
}
