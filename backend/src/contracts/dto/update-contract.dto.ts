import { IsString, IsOptional, IsDateString, IsNumber, IsEnum, IsArray } from 'class-validator';
import { ContractStatus } from '@prisma/client';

export class UpdateContractDto {
  @IsOptional()
  @IsString()
  contractName?: string;

  @IsOptional()
  @IsString()
  vendorId?: string;

  @IsOptional()
  @IsDateString()
  startDate?: string;

  @IsOptional()
  @IsDateString()
  endDate?: string;

  @IsOptional()
  @IsNumber()
  contractValue?: number;

  @IsOptional()
  @IsEnum(ContractStatus)
  status?: ContractStatus;

  @IsOptional()
  @IsString()
  slaProfileId?: string;

  @IsOptional()
  @IsString()
  workingHoursProfileId?: string;

  @IsOptional()
  @IsNumber()
  maxPenaltyCapPercent?: number;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  siteIds?: string[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  instrumentIds?: string[];
}
