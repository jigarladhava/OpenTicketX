import { IsString, IsOptional, IsDateString, IsNumber, IsEnum, IsArray, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { ContractStatus } from '@prisma/client';
import { ContractVendorShareDto } from './contract-vendor-share.dto';

export class CreateContractDto {
  @IsString()
  contractNumber: string;

  @IsString()
  contractName: string;

  @IsOptional()
  @IsString()
  vendorId?: string;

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

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ContractVendorShareDto)
  vendorShares?: ContractVendorShareDto[];
}
