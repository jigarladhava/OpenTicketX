import { IsString, IsOptional, IsDateString, IsNumber, IsEnum, IsArray } from 'class-validator';
import { ContractStatus } from '@prisma/client';

export class CreateContractDto {
  @IsString()
  contractNumber: string;

  @IsString()
  contractName: string;

  @IsString()
  vendorId: string;

  @IsString()
  tenderTypeId: string;

  @IsDateString()
  startDate: string;

  @IsDateString()
  endDate: string;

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
