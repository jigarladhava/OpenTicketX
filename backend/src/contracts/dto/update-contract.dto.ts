import { IsString, IsOptional, IsDateString, IsNumber } from 'class-validator';

export class UpdateContractDto {
  @IsOptional()
  @IsString()
  contractName?: string;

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
  @IsString({ each: true })
  siteIds?: string[];

  @IsOptional()
  @IsString({ each: true })
  instrumentIds?: string[];
}
